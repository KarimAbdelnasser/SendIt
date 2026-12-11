const { Server } = require('socket.io');
const mongoose = require('mongoose');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');
const User = require('./models/User');
const { userFromToken } = require('./auth');
const presence = require('./presence');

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
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    const firstSocket = !presence.presenceOf(userId);
    presence.add(userId, socket.id);

    const conversations = await Conversation.find({ 'members.user': socket.user._id }).select('_id members');
    const peerIds = new Set();
    conversations.forEach((c) => c.members.forEach((m) => peerIds.add(m.user.toString())));
    peerIds.delete(userId);

    if (firstSocket) {
      for (const peerId of peerIds) io.to(`user:${peerId}`).emit('presence', { userId, online: true, lastSeenAt: new Date() });
    }

    socket.emit('ready', {
      userId,
      onlineUserIds: [...peerIds].filter((id) => presence.presenceOf(id)),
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
      const conversationId = String(payload.conversationId || '');
      if (!mongoose.isValidObjectId(conversationId)) return;
      let conv = conversations.find((c) => c._id.toString() === conversationId);
      if (!conv) {
        // the socket connected before this conversation existed: look it up once
        conv = await Conversation.findById(conversationId).select('_id members');
        if (!conv || !conv.members.some((m) => m.user.toString() === userId)) return;
        conversations.push(conv);
      }
      for (const m of conv.members) {
        const memberId = m.user.toString();
        if (memberId === userId) continue;
        io.to(`user:${memberId}`).emit('typing', { conversationId, userId, isTyping: !!payload.isTyping });
      }
    });

    socket.on('read', async (payload = {}) => {
      const conversationId = String(payload.conversationId || '');
      const conv = await Conversation.findById(conversationId);
      if (!conv) return;
      const member = conv.members.find((m) => m.user.toString() === userId);
      if (!member) return;
      member.lastReadAt = new Date();
      await conv.save();
      await Message.updateMany(
        { conversation: conv._id, sender: { $ne: socket.user._id }, readBy: { $ne: socket.user._id } },
        { $addToSet: { readBy: socket.user._id, deliveredTo: socket.user._id } }
      );
      for (const m of conv.members) {
        const memberId = m.user.toString();
        if (memberId === userId) continue;
        io.to(`user:${memberId}`).emit('conversation:read', { conversationId, userId, at: member.lastReadAt });
      }
    });

    socket.on('disconnect', async () => {
      const wentOffline = presence.remove(userId, socket.id);
      if (!wentOffline) return;
      const lastSeenAt = new Date();
      await User.updateOne({ _id: socket.user._id }, { $set: { lastSeenAt } });
      for (const peerId of peerIds) io.to(`user:${peerId}`).emit('presence', { userId, online: false, lastSeenAt });
    });
  });

  return io;
}

module.exports = { attach, PREVIEW };
