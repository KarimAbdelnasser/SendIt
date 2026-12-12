const { Server } = require('socket.io');
const mongoose = require('mongoose');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');
const User = require('./models/User');
const { userFromToken } = require('./auth');
const presence = require('./presence');

/**
 * Realtime events (Socket.IO). Auth: handshake.auth.token (JWT).
 * Each socket joins room `user:<userId>`; events are addressed per user.
 *
 * Client -> server:
 *   typing  { conversationId, isTyping }
 *   read    { conversationId }            mark conversation read
 *
 * Server -> client:
 *   ready              { userId, onlineUserIds }       on connect (privacy-filtered)
 *   presence           { userId, online, lastSeenAt }  peer online/offline
 *   typing             { conversationId, userId, avatarUrl, avatarInitials, isTyping }
 *   message:new        message wire (per-recipient: starred/myReaction personal)
 *   message:updated    message wire (read receipts)
 *   message:deleted    { id, conversationId }          delete-for-everyone
 *   message:edited     { message }
 *   message:reaction   { messageId, conversationId, reactions }
 *   message:pinned     { messageId, conversationId, pinned }
 *   messages:delivered { messageIds, userId }
 *   conversation:new   { conversationId }
 *   conversation:read  { conversationId, userId, at }
 *   conversation:updated { conversationId }            rename/members/state: refetch
 *
 * Privacy: settings.online='nobody' suppresses presence broadcasts and
 * ready-list inclusion; settings.lastSeen='nobody' nulls lastSeenAt;
 * settings.readReceipts=false suppresses readBy + conversation:read.
 */

const PREVIEW = { text: 'Message', image: 'Photo', voice: 'Voice message' };

function attach(server) {
  const io = new Server(server, {
    cors: { origin: true, credentials: true },
    maxHttpBufferSize: 1e6,
    pingInterval: 20000,
    pingTimeout: 25000,
  });

  io.use(async (socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    const user = await userFromToken(token);
    if (!user) return next(new Error('unauthorized'));
    socket.user = user;
    return next();
  });

  io.on('connection', async (socket) => {
    try {
      const userId = socket.user._id.toString();
      socket.join(`user:${userId}`);

      const firstSocket = !presence.presenceOf(userId);
      presence.add(userId, socket.id);

      const conversations = await Conversation.find({ 'members.user': socket.user._id }).select('_id members');
      const peerIds = new Set();
      conversations.forEach((c) => c.members.forEach((m) => peerIds.add(m.user.toString())));
      peerIds.delete(userId);

      const mySettings = socket.user.getSettings();
      if (firstSocket && mySettings.online !== 'nobody') {
        const payload = {
          userId, online: true,
          lastSeenAt: mySettings.lastSeen === 'nobody' ? null : new Date(),
        };
        for (const peerId of peerIds) io.to(`user:${peerId}`).emit('presence', payload);
      }

      // Peers who hide their online status never appear as online.
      const peerUsers = peerIds.size
        ? await User.find({ _id: { $in: [...peerIds] } }).select('_id settings')
        : [];
      const hiddenOnline = new Set(
        peerUsers.filter((u) => u.getSettings().online === 'nobody').map((u) => u._id.toString())
      );
      socket.emit('ready', {
        userId,
        onlineUserIds: [...peerIds].filter((id) => presence.presenceOf(id) && !hiddenOnline.has(id)),
      });

      // Anything addressed to this user that never reached a socket counts as delivered now.
      const undelivered = await Message.find({
        conversation: { $in: conversations.map((c) => c._id) },
        sender: { $ne: socket.user._id },
        deliveredTo: { $ne: socket.user._id },
      }).limit(500);
      if (undelivered.length) {
        await Message.updateMany(
          { _id: { $in: undelivered.map((m) => m._id) } },
          { $addToSet: { deliveredTo: socket.user._id } }
        );
        const bySender = new Map();
        for (const m of undelivered) {
          const key = m.sender.toString();
          if (!bySender.has(key)) bySender.set(key, []);
          bySender.get(key).push(m._id.toString());
        }
        for (const [senderId, ids] of bySender) {
          io.to(`user:${senderId}`).emit('messages:delivered', { messageIds: ids, userId });
        }
      }

      socket.on('typing', async (payload = {}) => {
        try {
          const conversationId = String(payload.conversationId || '');
          if (!mongoose.isValidObjectId(conversationId)) return;
          let conv = conversations.find((c) => c._id.toString() === conversationId);
          if (!conv) {
            conv = await Conversation.findById(conversationId).select('_id members');
            if (!conv || !conv.members.some((m) => m.user.toString() === userId)) return;
            conversations.push(conv);
          }
          for (const m of conv.members) {
            const memberId = m.user.toString();
            if (memberId === userId) continue;
            io.to(`user:${memberId}`).emit('typing', {
              conversationId, userId, isTyping: !!payload.isTyping,
              // Avatar only, no name: clients show the typer's account logo.
              avatarUrl: socket.user.avatarId ? `/api/media/${socket.user.avatarId.toString()}` : null,
              avatarInitials: socket.user.displayName.trim().split(/\s+/).slice(0, 2)
                .map((w) => w[0]).join('').toUpperCase(),
            });
          }
        } catch (err) { /* typing is best-effort */ }
      });

      socket.on('read', async (payload = {}) => {
        try {
          const conversationId = String(payload.conversationId || '');
          if (!mongoose.isValidObjectId(conversationId)) return;
          const conv = await Conversation.findById(conversationId);
          if (!conv) return;
          const member = conv.members.find((m) => m.user.toString() === userId);
          if (!member) return;
          member.lastReadAt = new Date();
          member.markedUnread = false;
          await conv.save();
          // Fresh settings: the user may have toggled receipts since connect.
          const me = await User.findById(socket.user._id).select('settings');
          const receiptsOn = !me || me.getSettings().readReceipts;
          if (receiptsOn) {
            await Message.updateMany(
              { conversation: conv._id, sender: { $ne: socket.user._id }, readBy: { $ne: socket.user._id } },
              { $addToSet: { readBy: socket.user._id, deliveredTo: socket.user._id } }
            );
            for (const m of conv.members) {
              const memberId = m.user.toString();
              if (memberId === userId) continue;
              io.to(`user:${memberId}`).emit('conversation:read', { conversationId, userId, at: member.lastReadAt });
            }
          } else {
            await Message.updateMany(
              { conversation: conv._id, sender: { $ne: socket.user._id }, deliveredTo: { $ne: socket.user._id } },
              { $addToSet: { deliveredTo: socket.user._id } }
            );
          }
        } catch (err) { /* read receipts are best-effort */ }
      });

      socket.on('disconnect', async () => {
        try {
          const wentOffline = presence.remove(userId, socket.id);
          if (!wentOffline) return;
          const lastSeenAt = new Date();
          await User.updateOne({ _id: socket.user._id }, { $set: { lastSeenAt } });
          const me = await User.findById(socket.user._id).select('settings');
          const settings = me ? me.getSettings() : mySettings;
          if (settings.online === 'nobody') return; // peers never saw us online
          const payload = {
            userId, online: false,
            lastSeenAt: settings.lastSeen === 'nobody' ? null : lastSeenAt,
          };
          for (const peerId of peerIds) io.to(`user:${peerId}`).emit('presence', payload);
        } catch (err) { /* disconnect cleanup is best-effort */ }
      });
    } catch (err) {
      console.error('[realtime] connection setup failed:', err && err.message);
    }
  });

  return io;
}

module.exports = { attach, PREVIEW };
