const express = require('express');
const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const { requireAuth } = require('../auth');
const { isValidId, asyncHandler, fail, messageRateLimit } = require('../middleware');
const { presenceOf } = require('../presence');
const push = require('./push');

const router = express.Router();
const h = asyncHandler;

const PREVIEW = { text: 'Message', image: 'Photo', voice: 'Voice message', system: '' };
const EDIT_WINDOW_MS = 15 * 60 * 1000;

function previewFor(type, text) {
  if (type === 'text') return (text || '').slice(0, 120);
  return PREVIEW[type] || 'Message';
}

function emitToMembers(req, conv, event, payload, exceptUserId) {
  const io = req.app.get('io');
  if (!io) return;
  for (const m of conv.members) {
    const memberId = m.user.toString();
    if (exceptUserId && memberId === String(exceptUserId)) continue;
    io.to(`user:${memberId}`).emit(event, payload);
  }
}

// Per-recipient wire so starred/myReaction/deletedForMe are personal.
// Old clients simply ignore the extra fields.
function fanOutNewMessage(req, message, conv) {
  const io = req.app.get('io');
  if (!io) return;
  for (const m of conv.members) {
    const memberId = m.user.toString();
    io.to(`user:${memberId}`).emit('message:new', message.toWire(memberId));
  }
}

// Push to offline members only, respecting per-conversation mute.
// No-op without VAPID keys (notifyUser checks). Fire-and-forget.
async function notifyOfflineMembers(req, message, conv) {
  if (!push.pushEnabled) return;
  const now = new Date();
  const recipients = conv.members.filter((m) => !m.user.equals(req.user._id)
    && !presenceOf(m.user.toString())
    && !(m.mutedUntil && m.mutedUntil > now));
  if (!recipients.length) return;
  const users = await User.find({ _id: { $in: recipients.map((m) => m.user) } });
  const payload = {
    title: req.user.displayName || 'SendIt',
    body: previewFor(message.type, message.text) || 'New message',
    conversationId: conv._id.toString(),
    tag: `conversation-${conv._id.toString()}`,
  };
  await Promise.all(users.map((u) => push.notifyUser(u, payload).catch(() => {})));
}

// Shared post-send bookkeeping: lastMessage, un-archive recipients, fan out, push.
async function deliverNewMessage(req, message, conv) {
  conv.lastMessage = {
    text: previewFor(message.type, message.text), type: message.type,
    sender: req.user._id, at: message.createdAt,
  };
  conv.lastMessageAt = message.createdAt;
  for (const m of conv.members) {
    if (!m.user.equals(req.user._id)) m.archivedAt = null; // new message un-archives for recipients
  }
  await conv.save();
  fanOutNewMessage(req, message, conv);
  notifyOfflineMembers(req, message, conv).catch(() => {});
}

// Load message + its conversation and verify membership.
// Returns null after sending the error response.
async function loadMessageForMember(req, res, id) {
  if (!isValidId(id)) { fail(res, 404, 'not found', 'not_found'); return null; }
  const message = await Message.findById(id);
  if (!message) { fail(res, 404, 'not found', 'not_found'); return null; }
  const conv = await Conversation.findById(message.conversation);
  if (!conv || !conv.members.some((m) => m.user.equals(req.user._id))) {
    fail(res, 403, 'You are not in this conversation.', 'not_member');
    return null;
  }
  return { message, conv };
}

function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// Per-conversation clearedAt conditions so cleared history stays hidden.
function visibleInConversations(convs, meId) {
  return convs.map((conv) => {
    const me = conv.members.find((m) => m.user.equals(meId));
    const cond = { conversation: conv._id };
    if (me && me.clearedAt) cond.createdAt = { $gt: me.clearedAt };
    return cond;
  });
}

// --- Send -------------------------------------------------------------------
router.post('/', requireAuth, messageRateLimit, h(async (req, res) => {
  const conversationId = req.body && req.body.conversationId;
  if (!isValidId(conversationId)) return fail(res, 400, 'Invalid conversation.', 'invalid_conversation');
  const conv = await Conversation.findById(conversationId);
  if (!conv) return fail(res, 404, 'not found', 'not_found');
  if (!conv.members.some((m) => m.user.equals(req.user._id))) {
    return fail(res, 403, 'You are not in this conversation.', 'not_member');
  }

  const type = ['text', 'image', 'voice'].includes(req.body.type) ? req.body.type : 'text';
  const text = String(req.body.text || '').slice(0, 8000);
  if (type === 'text' && !text.trim()) return fail(res, 400, 'Message is empty.', 'empty_message');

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
  if (req.body.replyTo && isValidId(req.body.replyTo)) {
    doc.replyTo = new mongoose.Types.ObjectId(req.body.replyTo);
    const original = await Message.findById(req.body.replyTo);
    if (original && original.conversation.equals(conv._id)) {
      doc.replySnapshot = {
        refId: original._id,
        sender: original.sender,
        type: original.type,
        text: original.deleted ? '' : String(original.text || '').slice(0, 200),
        deleted: !!original.deleted,
      };
    }
  }

  const message = await Message.create(doc);
  await deliverNewMessage(req, message, conv);
  return res.status(201).json({ message: message.toWire(req.user._id) });
}));

// --- Global search / starred (must precede /:id routes) ---------------------
router.get('/search', requireAuth, h(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ messages: [] });
  const limit = Math.max(1, Math.min(parseInt(req.query.limit || '50', 10) || 50, 100));
  const convs = await Conversation.find({ 'members.user': req.user._id }).select('_id members');
  if (!convs.length) return res.json({ messages: [] });
  const msgs = await Message.find({
    $or: visibleInConversations(convs, req.user._id),
    type: { $ne: 'system' },
    deleted: { $ne: true },
    deletedFor: { $ne: req.user._id },
    text: new RegExp(escapeRegex(q), 'i'),
  }).sort({ createdAt: -1, _id: -1 }).limit(limit);
  return res.json({ messages: msgs.map((m) => m.toWire(req.user._id)) });
}));

router.get('/starred', requireAuth, h(async (req, res) => {
  const limit = Math.max(1, Math.min(parseInt(req.query.limit || '100', 10) || 100, 200));
  const convs = await Conversation.find({ 'members.user': req.user._id }).select('_id members');
  if (!convs.length) return res.json({ messages: [] });
  const msgs = await Message.find({
    $or: visibleInConversations(convs, req.user._id),
    starredBy: req.user._id,
    deleted: { $ne: true },
    deletedFor: { $ne: req.user._id },
  }).sort({ createdAt: -1, _id: -1 }).limit(limit);
  return res.json({ messages: msgs.map((m) => m.toWire(req.user._id)) });
}));

// --- Reactions --------------------------------------------------------------
router.post('/:id/reactions', requireAuth, h(async (req, res) => {
  const emoji = typeof (req.body && req.body.emoji) === 'string' ? req.body.emoji.trim() : '';
  // One emoji (incl. ZWJ/skin-tone sequences), no whitespace/control chars.
  if (!emoji || emoji.length > 32 || [...emoji].length > 8 || /[\s\u0000-\u001f\u007f]/.test(emoji)) {
    return fail(res, 400, 'Invalid emoji.', 'invalid_emoji');
  }
  const loaded = await loadMessageForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { message, conv } = loaded;
  if (message.deleted) return fail(res, 400, 'Cannot react to a deleted message.', 'message_deleted');

  const existing = (message.reactions || []).find((r) => r.user.equals(req.user._id));
  if (existing && existing.emoji === emoji) {
    message.reactions = message.reactions.filter((r) => !r.user.equals(req.user._id));
  } else if (existing) {
    existing.emoji = emoji;
    existing.createdAt = new Date();
  } else {
    message.reactions.push({ user: req.user._id, emoji });
  }
  await message.save();
  emitToMembers(req, conv, 'message:reaction', {
    messageId: message._id.toString(),
    conversationId: conv._id.toString(),
    reactions: Message.aggregateReactions(message.reactions),
  });
  return res.json({ message: message.toWire(req.user._id) });
}));

// --- Edit -------------------------------------------------------------------
router.patch('/:id', requireAuth, h(async (req, res) => {
  const loaded = await loadMessageForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { message, conv } = loaded;
  if (!message.sender.equals(req.user._id)) {
    return fail(res, 403, 'You can only edit your own messages.', 'not_sender');
  }
  if (message.deleted) return fail(res, 400, 'Cannot edit a deleted message.', 'message_deleted');
  if (message.type !== 'text') return fail(res, 400, 'Only text messages can be edited.', 'not_text');
  if (Date.now() - new Date(message.createdAt).getTime() > EDIT_WINDOW_MS) {
    return fail(res, 403, 'Messages can only be edited within 15 minutes.', 'edit_window_expired');
  }
  const text = typeof (req.body && req.body.text) === 'string' ? req.body.text.slice(0, 8000) : '';
  if (!text.trim()) return fail(res, 400, 'Message is empty.', 'empty_message');
  message.text = text;
  message.editedAt = new Date();
  await message.save();
  // Per-recipient wire (starred/myReaction are personal).
  const io = req.app.get('io');
  if (io) {
    for (const m of conv.members) {
      io.to(`user:${m.user.toString()}`).emit('message:edited', { message: message.toWire(m.user) });
    }
  }
  return res.json({ message: message.toWire(req.user._id) });
}));

// --- Forward ----------------------------------------------------------------
router.post('/:id/forward', requireAuth, messageRateLimit, h(async (req, res) => {
  const loaded = await loadMessageForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { message: source } = loaded;
  if (source.deleted) return fail(res, 400, 'Cannot forward a deleted message.', 'message_deleted');
  if ((source.deletedFor || []).some((u) => u.equals(req.user._id))) {
    return fail(res, 400, 'Cannot forward a message you deleted.', 'message_deleted');
  }
  const targetId = req.body && req.body.conversationId;
  if (!isValidId(targetId)) return fail(res, 400, 'Invalid conversation.', 'invalid_conversation');
  const target = await Conversation.findById(targetId);
  if (!target) return fail(res, 404, 'not found', 'not_found');
  if (!target.members.some((m) => m.user.equals(req.user._id))) {
    return fail(res, 403, 'You are not in this conversation.', 'not_member');
  }
  const message = await Message.create({
    conversation: target._id,
    sender: req.user._id,
    type: source.type === 'system' ? 'text' : source.type,
    text: source.text || '',
    media: source.media && source.media.id ? {
      id: source.media.id, mime: source.media.mime, size: source.media.size,
      durationMs: source.media.durationMs, width: source.media.width,
      height: source.media.height, name: source.media.name,
    } : undefined,
    forwarded: true,
    deliveredTo: [req.user._id],
    readBy: [req.user._id],
  });
  await deliverNewMessage(req, message, target);
  return res.status(201).json({ message: message.toWire(req.user._id) });
}));

// --- Pin / star ---------------------------------------------------------------
router.post('/:id/pin', requireAuth, h(async (req, res) => {
  const loaded = await loadMessageForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { message, conv } = loaded;
  let pinned;
  if (req.body && req.body.pinned !== undefined) {
    if (typeof req.body.pinned !== 'boolean') return fail(res, 400, 'pinned must be a boolean.', 'invalid_pinned');
    pinned = req.body.pinned;
  } else pinned = !message.pinned;
  message.pinned = pinned;
  message.pinnedBy = pinned ? req.user._id : null;
  message.pinnedAt = pinned ? new Date() : null;
  await message.save();
  emitToMembers(req, conv, 'message:pinned', {
    messageId: message._id.toString(),
    conversationId: conv._id.toString(),
    pinned,
  });
  return res.json({ message: message.toWire(req.user._id) });
}));

router.post('/:id/star', requireAuth, h(async (req, res) => {
  const loaded = await loadMessageForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { message } = loaded;
  const currently = (message.starredBy || []).some((u) => u.equals(req.user._id));
  let starred;
  if (req.body && req.body.starred !== undefined) {
    if (typeof req.body.starred !== 'boolean') return fail(res, 400, 'starred must be a boolean.', 'invalid_starred');
    starred = req.body.starred;
  } else starred = !currently;
  if (starred && !currently) message.starredBy.push(req.user._id);
  if (!starred && currently) message.starredBy = message.starredBy.filter((u) => !u.equals(req.user._id));
  await message.save();
  return res.json({ message: message.toWire(req.user._id) });
}));

// --- Read receipts ------------------------------------------------------------
router.post('/:id/read', requireAuth, h(async (req, res) => {
  const loaded = await loadMessageForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { message, conv } = loaded;
  const receiptsOn = req.user.getSettings().readReceipts;

  if (receiptsOn && !message.readBy.some((id) => id.equals(req.user._id))) message.readBy.push(req.user._id);
  if (!message.deliveredTo.some((id) => id.equals(req.user._id))) message.deliveredTo.push(req.user._id);
  await message.save();

  const member = conv.members.find((m) => m.user.equals(req.user._id));
  member.lastReadAt = new Date();
  member.markedUnread = false;
  await conv.save();

  if (receiptsOn) {
    const io = req.app.get('io');
    if (io) {
      for (const m of conv.members) {
        io.to(`user:${m.user.toString()}`).emit('message:updated', message.toWire(m.user));
      }
    }
  }
  return res.json({ ok: true });
}));

router.post('/read-all/:conversationId', requireAuth, h(async (req, res) => {
  if (!isValidId(req.params.conversationId)) return fail(res, 404, 'not found', 'not_found');
  const conv = await Conversation.findById(req.params.conversationId);
  if (!conv) return fail(res, 404, 'not found', 'not_found');
  const member = conv.members.find((m) => m.user.equals(req.user._id));
  if (!member) return fail(res, 403, 'You are not in this conversation.', 'not_member');
  const now = new Date();
  member.lastReadAt = now;
  member.markedUnread = false;
  await conv.save();

  const receiptsOn = req.user.getSettings().readReceipts;
  if (receiptsOn) {
    await Message.updateMany(
      { conversation: conv._id, sender: { $ne: req.user._id }, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id, deliveredTo: req.user._id } }
    );
    emitToMembers(req, conv, 'conversation:read', {
      conversationId: conv._id.toString(), userId: req.user._id.toString(), at: now,
    }, req.user._id);
  } else {
    // Own unread state still clears; peers get no readBy and no event.
    await Message.updateMany(
      { conversation: conv._id, sender: { $ne: req.user._id }, deliveredTo: { $ne: req.user._id } },
      { $addToSet: { deliveredTo: req.user._id } }
    );
  }
  return res.json({ ok: true });
}));

// --- Delete (scope=everyone default | scope=me) -------------------------------
router.delete('/:id', requireAuth, h(async (req, res) => {
  const scope = String((req.query && req.query.scope) || (req.body && req.body.scope) || 'everyone');
  if (!['everyone', 'me'].includes(scope)) return fail(res, 400, 'Invalid scope.', 'invalid_scope');
  const loaded = await loadMessageForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { message, conv } = loaded;

  if (scope === 'me') {
    if (!(message.deletedFor || []).some((u) => u.equals(req.user._id))) {
      message.deletedFor.push(req.user._id);
      await message.save();
    }
    return res.json({ ok: true }); // requester-only, no broadcast
  }

  if (!message.sender.equals(req.user._id)) {
    return fail(res, 403, 'You can only delete your own messages.', 'not_sender');
  }
  message.text = '';
  message.media = { id: null };
  message.type = 'text';
  message.deleted = true;
  message.pinned = false;
  message.pinnedBy = null;
  message.pinnedAt = null;
  await message.save();
  emitToMembers(req, conv, 'message:deleted', {
    id: message._id.toString(), conversationId: message.conversation.toString(),
  });
  return res.json({ ok: true });
}));

module.exports = { router, previewFor, fanOutNewMessage, emitToMembers };
