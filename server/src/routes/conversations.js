const express = require('express');
const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const { requireAuth } = require('../auth');
const { presenceOf } = require('../presence');
const { isValidId, asyncHandler, fail } = require('../middleware');

const router = express.Router();
const h = asyncHandler;

function directKeyFor(a, b) {
  return [a.toString(), b.toString()].sort().join(':');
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

async function decorate(conv, me) {
  const memberIds = conv.members.map((m) => m.user.toString());
  const users = await User.find({ _id: { $in: memberIds } });
  const byId = new Map(users.map((u) => [u._id.toString(), u]));
  const meMember = conv.members.find((m) => m.user.equals(me._id));
  const lastReadAt = meMember && meMember.lastReadAt ? meMember.lastReadAt : new Date(0);
  const clearedAt = meMember && meMember.clearedAt ? meMember.clearedAt : null;
  const unreadSince = clearedAt && clearedAt > lastReadAt ? clearedAt : lastReadAt;
  let unread = await Message.countDocuments({
    conversation: conv._id,
    sender: { $ne: me._id },
    createdAt: { $gt: unreadSince },
    type: { $ne: 'system' },
    deleted: { $ne: true },
    deletedFor: { $ne: me._id },
  });
  if (meMember && meMember.markedUnread) unread = Math.max(1, unread);

  const other = conv.type === 'direct'
    ? conv.members.map((m) => byId.get(m.user.toString())).find((u) => u && !u._id.equals(me._id))
    : null;

  const lastMessageVisible = conv.lastMessage && conv.lastMessage.at
    && !(clearedAt && new Date(conv.lastMessage.at) <= clearedAt);

  return {
    id: conv._id.toString(),
    type: conv.type,
    title: conv.type === 'direct'
      ? (other ? other.displayName : 'Conversation')
      : (conv.title || 'Group'),
    avatarUrl: conv.type === 'direct'
      ? (other && other.avatarId ? `/api/media/${other.avatarId.toString()}` : null)
      : (conv.avatarId ? `/api/media/${conv.avatarId.toString()}` : null),
    members: conv.members.map((m) => {
      const u = byId.get(m.user.toString());
      const isMe = m.user.equals(me._id);
      const settings = u ? u.getSettings() : { lastSeen: 'everyone', online: 'everyone' };
      return {
        id: m.user.toString(),
        role: m.role,
        displayName: u ? u.displayName : 'Deleted user',
        username: u ? u.username : '',
        bio: u ? u.bio : '',
        about: u ? u.bio : '',
        avatarUrl: u && u.avatarId ? `/api/media/${u.avatarId.toString()}` : null,
        online: (!isMe && settings.online === 'nobody') ? false : presenceOf(m.user.toString()),
        lastSeenAt: (!u || (!isMe && settings.lastSeen === 'nobody')) ? null : u.lastSeenAt,
      };
    }),
    otherUserId: other ? other._id.toString() : null,
    lastMessage: lastMessageVisible ? {
      text: conv.lastMessage.text || '',
      type: conv.lastMessage.type || 'text',
      senderId: conv.lastMessage.sender ? conv.lastMessage.sender.toString() : null,
      at: conv.lastMessage.at,
    } : null,
    lastMessageAt: conv.lastMessageAt,
    unreadCount: unread,
    state: {
      archived: !!(meMember && meMember.archivedAt),
      archivedAt: meMember ? (meMember.archivedAt || null) : null,
      mutedUntil: meMember ? (meMember.mutedUntil || null) : null,
      pinned: !!(meMember && meMember.pinnedAt),
      pinnedAt: meMember ? (meMember.pinnedAt || null) : null,
      markedUnread: !!(meMember && meMember.markedUnread),
      clearedAt,
    },
    createdAt: conv.createdAt,
  };
}

// Load conversation + my membership, or send 404/403 and return null.
async function loadConversationForMember(req, res, id) {
  if (!isValidId(id)) { fail(res, 404, 'not found', 'not_found'); return null; }
  const conv = await Conversation.findById(id);
  if (!conv) { fail(res, 404, 'not found', 'not_found'); return null; }
  const meMember = conv.members.find((m) => m.user.equals(req.user._id));
  if (!meMember) { fail(res, 403, 'You are not in this conversation.', 'not_member'); return null; }
  return { conv, meMember };
}

router.get('/', requireAuth, h(async (req, res) => {
  const convs = await Conversation.find({ 'members.user': req.user._id })
    .sort({ lastMessageAt: -1, createdAt: -1 })
    .limit(200);
  const out = [];
  for (const conv of convs) out.push(await decorate(conv, req.user));
  // Pinned conversations first, then most recent activity.
  out.sort((a, b) => {
    if (a.state.pinned !== b.state.pinned) return a.state.pinned ? -1 : 1;
    const at = new Date(a.lastMessageAt || a.createdAt).getTime();
    const bt = new Date(b.lastMessageAt || b.createdAt).getTime();
    return bt - at;
  });
  res.json({ conversations: out });
}));

router.post('/direct', requireAuth, h(async (req, res) => {
  const targetId = String((req.body && req.body.userId) || '');
  if (!isValidId(targetId)) return fail(res, 400, 'Pick someone to message.', 'invalid_user');
  if (targetId === req.user._id.toString()) return fail(res, 400, 'You cannot message yourself.', 'self_message');
  const target = await User.findById(targetId);
  if (!target) return fail(res, 404, 'That user does not exist.', 'not_found');

  const key = directKeyFor(req.user._id, target._id);
  let conv = await Conversation.findOne({ directKey: key });
  if (!conv) {
    conv = await Conversation.create({
      type: 'direct',
      directKey: key,
      createdBy: req.user._id,
      members: [{ user: req.user._id, role: 'owner' }, { user: target._id, role: 'member' }],
    });
    emitToMembers(req, conv, 'conversation:new', { conversationId: conv._id.toString() });
  }
  return res.json({ conversation: await decorate(conv, req.user) });
}));

router.post('/group', requireAuth, h(async (req, res) => {
  const title = String((req.body && req.body.title) || '').trim().slice(0, 60);
  const memberIds = Array.isArray(req.body && req.body.memberIds)
    ? req.body.memberIds.filter((id) => isValidId(id)) : [];
  if (!title) return fail(res, 400, 'Give the group a name.', 'invalid_title');
  if (memberIds.length < 1) return fail(res, 400, 'Add at least one other person.', 'no_members');

  const members = [{ user: req.user._id, role: 'owner' }];
  const seen = new Set([req.user._id.toString()]);
  for (const id of memberIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    members.push({ user: id, role: 'member' });
  }
  const conv = await Conversation.create({ type: 'group', title, createdBy: req.user._id, members });
  await Message.create({
    conversation: conv._id,
    sender: req.user._id,
    type: 'system',
    text: `${req.user.displayName} created "${title}".`,
  });
  emitToMembers(req, conv, 'conversation:new', { conversationId: conv._id.toString() });
  return res.status(201).json({ conversation: await decorate(conv, req.user) });
}));

router.get('/:id', requireAuth, h(async (req, res) => {
  const loaded = await loadConversationForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  return res.json({ conversation: await decorate(loaded.conv, req.user) });
}));

router.patch('/:id', requireAuth, h(async (req, res) => {
  const loaded = await loadConversationForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { conv } = loaded;
  let changed = false;
  if (conv.type === 'group' && typeof req.body.title === 'string') {
    const title = req.body.title.trim().slice(0, 60);
    if (title && title !== conv.title) { conv.title = title; changed = true; }
  }
  if (req.body.avatarId === null) { conv.avatarId = null; changed = true; }
  if (typeof req.body.avatarId === 'string' && isValidId(req.body.avatarId)) {
    conv.avatarId = new mongoose.Types.ObjectId(req.body.avatarId);
    changed = true;
  }
  await conv.save();
  if (changed) {
    emitToMembers(req, conv, 'conversation:updated', { conversationId: conv._id.toString() }, req.user._id);
  }
  return res.json({ conversation: await decorate(conv, req.user) });
}));

// --- Per-user state -----------------------------------------------------------
router.patch('/:id/state', requireAuth, h(async (req, res) => {
  const loaded = await loadConversationForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { conv, meMember } = loaded;
  const body = req.body || {};
  const now = new Date();

  for (const key of ['archived', 'pinned', 'markedUnread']) {
    if (body[key] !== undefined && typeof body[key] !== 'boolean') {
      return fail(res, 400, `${key} must be a boolean.`, 'invalid_state');
    }
  }
  if (body.mutedUntil !== undefined && body.mutedUntil !== null) {
    const when = new Date(body.mutedUntil);
    if (typeof body.mutedUntil !== 'string' || Number.isNaN(when.getTime())) {
      return fail(res, 400, 'mutedUntil must be an ISO date or null.', 'invalid_state');
    }
    meMember.mutedUntil = when;
  } else if (body.mutedUntil === null) {
    meMember.mutedUntil = null;
  }
  if (body.archived !== undefined) meMember.archivedAt = body.archived ? now : null;
  if (body.pinned !== undefined) meMember.pinnedAt = body.pinned ? now : null;
  if (body.markedUnread !== undefined) meMember.markedUnread = body.markedUnread;

  await conv.save();
  // Sync my other devices; this state is private to me.
  const io = req.app.get('io');
  if (io) io.to(`user:${req.user._id.toString()}`).emit('conversation:updated', { conversationId: conv._id.toString() });
  return res.json({ conversation: await decorate(conv, req.user) });
}));

router.post('/:id/clear', requireAuth, h(async (req, res) => {
  const loaded = await loadConversationForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { conv, meMember } = loaded;
  const now = new Date();
  meMember.clearedAt = now;
  meMember.lastReadAt = now;
  meMember.markedUnread = false;
  await conv.save();
  const io = req.app.get('io');
  if (io) io.to(`user:${req.user._id.toString()}`).emit('conversation:updated', { conversationId: conv._id.toString() });
  return res.json({ ok: true, conversation: await decorate(conv, req.user) });
}));

router.get('/:id/pinned', requireAuth, h(async (req, res) => {
  const loaded = await loadConversationForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { conv, meMember } = loaded;
  const filter = {
    conversation: conv._id,
    pinned: true,
    deleted: { $ne: true },
    deletedFor: { $ne: req.user._id },
  };
  if (meMember.clearedAt) filter.createdAt = { $gt: meMember.clearedAt };
  const msgs = await Message.find(filter).sort({ createdAt: -1, _id: -1 }).limit(100);
  return res.json({ messages: msgs.map((m) => m.toWire(req.user._id)) });
}));

router.post('/:id/members', requireAuth, h(async (req, res) => {
  if (!isValidId(req.params.id)) return fail(res, 404, 'not found', 'not_found');
  const conv = await Conversation.findById(req.params.id);
  if (!conv || conv.type !== 'group') return fail(res, 404, 'not found', 'not_found');
  if (!conv.members.some((m) => m.user.equals(req.user._id))) {
    return fail(res, 403, 'You are not in this conversation.', 'not_member');
  }
  const userId = String((req.body && req.body.userId) || '');
  if (!isValidId(userId)) return fail(res, 400, 'Pick someone to add.', 'invalid_user');
  if (conv.members.some((m) => m.user.toString() === userId)) return fail(res, 409, 'Already in this group.', 'already_member');
  const user = await User.findById(userId);
  if (!user) return fail(res, 404, 'That user does not exist.', 'not_found');
  conv.members.push({ user: userId, role: 'member' });
  await conv.save();
  await Message.create({
    conversation: conv._id, sender: req.user._id, type: 'system',
    text: `${req.user.displayName} added ${user.displayName}.`,
  });
  emitToMembers(req, conv, 'conversation:updated', { conversationId: conv._id.toString() }, req.user._id);
  const io = req.app.get('io');
  if (io) io.to(`user:${userId}`).emit('conversation:new', { conversationId: conv._id.toString() });
  return res.json({ conversation: await decorate(conv, req.user) });
}));

router.delete('/:id/members/:userId', requireAuth, h(async (req, res) => {
  if (!isValidId(req.params.id)) return fail(res, 404, 'not found', 'not_found');
  const conv = await Conversation.findById(req.params.id);
  if (!conv || conv.type !== 'group') return fail(res, 404, 'not found', 'not_found');
  const me = conv.members.find((m) => m.user.equals(req.user._id));
  if (!me) return fail(res, 403, 'You are not in this conversation.', 'not_member');
  const target = conv.members.find((m) => m.user.toString() === req.params.userId);
  if (!target) return fail(res, 404, 'Not a member.', 'not_found');
  if (!target.user.equals(req.user._id) && me.role !== 'owner') {
    return fail(res, 403, 'Only the owner can remove people.', 'not_owner');
  }
  const removedId = target.user.toString();
  conv.members = conv.members.filter((m) => !m.user.equals(target.user));
  await conv.save();
  emitToMembers(req, conv, 'conversation:updated', { conversationId: conv._id.toString() });
  const io = req.app.get('io');
  if (io) io.to(`user:${removedId}`).emit('conversation:updated', { conversationId: conv._id.toString() });
  return res.json({ ok: true, conversation: await decorate(conv, req.user) });
}));

// --- Message history with cursor pagination -----------------------------------
// ?cursor=<messageId> (alias of legacy ?before=<id>): messages strictly older
// than the anchor, stable order createdAt desc + _id desc tiebreak.
// Response messages are oldest-first (legacy shape) plus nextCursor/hasMore.
router.get('/:id/messages', requireAuth, h(async (req, res) => {
  const loaded = await loadConversationForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { conv, meMember } = loaded;

  // Opening the thread clears a manual mark-unread (read-all clears unread).
  if (meMember.markedUnread) {
    meMember.markedUnread = false;
    await conv.save();
  }

  const limit = Math.max(1, Math.min(parseInt(req.query.limit || '40', 10) || 40, 100));
  const conditions = [{
    conversation: conv._id,
    deletedFor: { $ne: req.user._id },
  }];
  if (meMember.clearedAt) conditions.push({ createdAt: { $gt: meMember.clearedAt } });

  const anchorId = req.query.cursor || req.query.before;
  if (anchorId !== undefined && anchorId !== '') {
    if (!isValidId(String(anchorId))) return fail(res, 400, 'Invalid cursor.', 'invalid_cursor');
    const anchor = await Message.findById(anchorId);
    if (anchor) {
      conditions.push({
        $or: [
          { createdAt: { $lt: anchor.createdAt } },
          { createdAt: anchor.createdAt, _id: { $lt: anchor._id } },
        ],
      });
    }
  }

  const msgs = await Message.find({ $and: conditions })
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit + 1);
  const hasMore = msgs.length > limit;
  const page = hasMore ? msgs.slice(0, limit) : msgs;
  const nextCursor = hasMore && page.length ? page[page.length - 1]._id.toString() : null;
  return res.json({
    messages: page.reverse().map((m) => m.toWire(req.user._id)),
    hasMore,
    nextCursor,
  });
}));

router.get('/:id/search', requireAuth, h(async (req, res) => {
  const loaded = await loadConversationForMember(req, res, req.params.id);
  if (!loaded) return undefined;
  const { conv, meMember } = loaded;
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ messages: [] });
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const filter = {
    conversation: conv._id,
    text: rx,
    deleted: { $ne: true },
    deletedFor: { $ne: req.user._id },
  };
  if (meMember.clearedAt) filter.createdAt = { $gt: meMember.clearedAt };
  const msgs = await Message.find(filter).sort({ createdAt: -1, _id: -1 }).limit(50);
  return res.json({ messages: msgs.map((m) => m.toWire(req.user._id)) });
}));

module.exports = { router, decorate, directKeyFor };
