const express = require('express');
const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const { requireAuth } = require('../auth');
const { presenceOf } = require('../presence');
const { notifyUser } = require('./push');

const router = express.Router();

const PREVIEW = { text: 'Message', image: 'Photo', voice: 'Voice message', system: '' };

function previewFor(type, text) {
  if (type === 'text') return (text || '').slice(0, 120);
  return PREVIEW[type] || 'Message';
}

/**
 * A block stops direct contact in both directions: the person you blocked cannot write to
 * you, and you cannot write to them. Groups are left alone, as on Messenger, so a block
 * does not silently remove you from a conversation other people are still having.
 */
function blockedBetween(conv, user) {
  if (conv.type !== 'direct') return false;
  const other = conv.members.find((m) => !m.user.equals(user._id));
  if (!other) return false;
  if ((user.blocked || []).some((id) => id.equals(other.user))) return true;
  return false;
}

async function peerBlockedMe(conv, user) {
  if (conv.type !== 'direct') return false;
  const other = conv.members.find((m) => !m.user.equals(user._id));
  if (!other) return false;
  const peer = await User.findById(other.user).select('blocked');
  return Boolean(peer && (peer.blocked || []).some((id) => id.equals(user._id)));
}

/** Push to the people who are not already connected, so a closed app still hears about it. */
async function pushToOfflineMembers(message, conv, sender) {
  const preview = previewFor(message.type, message.text);
  for (const m of conv.members) {
    const memberId = m.user.toString();
    if (memberId === sender._id.toString()) continue;
    if (presenceOf(memberId)) continue;
    try {
      const member = await User.findById(memberId);
      if (!member) continue;
      await notifyUser(member, {
        title: conv.type === 'group' ? `${conv.title || 'Group'} · ${sender.displayName}` : sender.displayName,
        body: preview,
        conversationId: conv._id.toString(),
        messageId: message._id.toString(),
        type: message.type,
      });
    } catch (err) {
      // A push that fails is not a failed message.
    }
  }
}

async function fanOutNewMessage(req, message, conv) {
  const io = req.app.get('io');
  const wire = message.toWire();
  const memberIds = conv.members.map((m) => m.user.toString());
  if (!io) return;
  for (const memberId of memberIds) {
    const sockets = io.sockets.adapter.rooms.get(`user:${memberId}`);
    if (!sockets) continue;
    for (const sid of sockets) io.to(sid).emit('message:new', wire);
  }
}

router.post('/', requireAuth, async (req, res) => {
  const conv = await Conversation.findById(req.body.conversationId);
  if (!conv) return res.status(404).json({ error: 'not found' });
  if (!conv.members.some((m) => m.user.equals(req.user._id))) return res.status(403).json({ error: 'You are not in this conversation.' });
  if (blockedBetween(conv, req.user) || await peerBlockedMe(conv, req.user)) {
    return res.status(403).json({ error: 'You can no longer message this person.' });
  }

  const type = ['text', 'image', 'voice'].includes(req.body.type) ? req.body.type : 'text';
  const text = String(req.body.text || '').slice(0, 8000);
  if (type === 'text' && !text.trim()) return res.status(400).json({ error: 'Message is empty.' });

  const doc = {
    conversation: conv._id,
    sender: req.user._id,
    type,
    text,
    deliveredTo: [req.user._id],
    readBy: [req.user._id],
    clientId: typeof req.body.clientId === 'string' ? req.body.clientId.slice(0, 64) : null,
  };
  if (req.body.mediaId && mongoose.isValidObjectId(req.body.mediaId)) {
    doc.media = {
      id: new mongoose.Types.ObjectId(req.body.mediaId),
      mime: String(req.body.mediaMime || ''),
      size: Number(req.body.mediaSize || 0),
      durationMs: Number(req.body.mediaDuration || 0),
      width: Number(req.body.mediaWidth || 0),
      height: Number(req.body.mediaHeight || 0),
      name: String(req.body.mediaName || ''),
    };
  }
  if (req.body.replyTo && mongoose.isValidObjectId(req.body.replyTo)) doc.replyTo = new mongoose.Types.ObjectId(req.body.replyTo);

  const message = await Message.create(doc);

  conv.lastMessage = { text: previewFor(type, text), type, sender: req.user._id, at: message.createdAt };
  conv.lastMessageAt = message.createdAt;
  await conv.save();

  await fanOutNewMessage(req, message, conv);
  pushToOfflineMembers(message, conv, req.user);
  res.status(201).json({ message: message.toWire() });
});

router.post('/:id/read', requireAuth, async (req, res) => {
  const message = await Message.findById(req.params.id);
  if (!message) return res.status(404).json({ error: 'not found' });
  const conv = await Conversation.findById(message.conversation);
  if (!conv || !conv.members.some((m) => m.user.equals(req.user._id))) return res.status(403).json({ error: 'You are not in this conversation.' });

  if (!message.readBy.some((id) => id.equals(req.user._id))) message.readBy.push(req.user._id);
  if (!message.deliveredTo.some((id) => id.equals(req.user._id))) message.deliveredTo.push(req.user._id);
  await message.save();

  const member = conv.members.find((m) => m.user.equals(req.user._id));
  member.lastReadAt = new Date();
  await conv.save();

  const io = req.app.get('io');
  if (io) {
    const wire = message.toWire();
    for (const m of conv.members) {
      const sockets = io.sockets.adapter.rooms.get(`user:${m.user.toString()}`);
      if (!sockets) continue;
      for (const sid of sockets) io.to(sid).emit('message:updated', wire);
    }
  }
  res.json({ ok: true });
});

router.post('/read-all/:conversationId', requireAuth, async (req, res) => {
  const conv = await Conversation.findById(req.params.conversationId);
  if (!conv) return res.status(404).json({ error: 'not found' });
  const member = conv.members.find((m) => m.user.equals(req.user._id));
  if (!member) return res.status(403).json({ error: 'You are not in this conversation.' });
  member.lastReadAt = new Date();
  await conv.save();
  const now = new Date();
  await Message.updateMany(
    { conversation: conv._id, sender: { $ne: req.user._id }, readBy: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id, deliveredTo: req.user._id } }
  );
  const io = req.app.get('io');
  if (io) {
    for (const m of conv.members) {
      if (m.user.equals(req.user._id)) continue;
      const sockets = io.sockets.adapter.rooms.get(`user:${m.user.toString()}`);
      if (!sockets) continue;
      for (const sid of sockets) io.to(sid).emit('conversation:read', { conversationId: conv._id.toString(), userId: req.user._id.toString(), at: now });
    }
  }
  res.json({ ok: true });
});

router.delete('/:id', requireAuth, async (req, res) => {
  const message = await Message.findById(req.params.id);
  if (!message) return res.status(404).json({ error: 'not found' });
  if (!message.sender.equals(req.user._id)) return res.status(403).json({ error: 'You can only delete your own messages.' });
  message.text = '';
  message.media = { id: null };
  message.type = 'text';
  message.deleted = true;
  await message.save();
  const io = req.app.get('io');
  if (io) {
    const conv = await Conversation.findById(message.conversation);
    for (const m of conv.members) {
      const sockets = io.sockets.adapter.rooms.get(`user:${m.user.toString()}`);
      if (!sockets) continue;
      for (const sid of sockets) io.to(sid).emit('message:deleted', { id: message._id.toString(), conversationId: message.conversation.toString() });
    }
  }
  res.json({ ok: true });
});

module.exports = { router, previewFor };
