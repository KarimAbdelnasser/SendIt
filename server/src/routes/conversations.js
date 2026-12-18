const express = require('express');
const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const { requireAuth } = require('../auth');
const { presenceOf } = require('../presence');

const router = express.Router();

function directKeyFor(a, b) {
  return [a.toString(), b.toString()].sort().join(':');
}

async function decorate(conv, me) {
  const memberIds = conv.members.map((m) => m.user.toString());
  const users = await User.find({ _id: { $in: memberIds } });
  const byId = new Map(users.map((u) => [u._id.toString(), u]));
  const meMember = conv.members.find((m) => m.user.equals(me._id));
  const lastReadAt = meMember && meMember.lastReadAt ? meMember.lastReadAt : new Date(0);
  const unread = await Message.countDocuments({
    conversation: conv._id,
    sender: { $ne: me._id },
    createdAt: { $gt: lastReadAt },
    type: { $ne: 'system' },
  });
  const other = conv.type === 'direct'
    ? conv.members.map((m) => byId.get(m.user.toString())).find((u) => u && !u._id.equals(me._id))
    : null;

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
      return {
        id: m.user.toString(),
        role: m.role,
        displayName: u ? u.displayName : 'Deleted user',
        username: u ? u.username : '',
        avatarUrl: u && u.avatarId ? `/api/media/${u.avatarId.toString()}` : null,
        online: presenceOf(m.user.toString()),
        lastSeenAt: u ? u.lastSeenAt : null,
      };
    }),
    otherUserId: other ? other._id.toString() : null,
    lastMessage: conv.lastMessage && conv.lastMessage.at ? {
      text: conv.lastMessage.text || '',
      type: conv.lastMessage.type || 'text',
      senderId: conv.lastMessage.sender ? conv.lastMessage.sender.toString() : null,
      at: conv.lastMessage.at,
    } : null,
    lastMessageAt: conv.lastMessageAt,
    unreadCount: unread,
    createdAt: conv.createdAt,
  };
}

router.get('/', requireAuth, async (req, res) => {
  const convs = await Conversation.find({ 'members.user': req.user._id })
    .sort({ lastMessageAt: -1, createdAt: -1 })
    .limit(200);
  // A blocked person's thread leaves your list. Their copy stays, with sending closed.
  const blocked = new Set((req.user.blocked || []).map((id) => id.toString()));
  const out = [];
  for (const conv of convs) {
    if (conv.type === 'direct') {
      const other = conv.members.find((m) => !m.user.equals(req.user._id));
      if (other && blocked.has(other.user.toString())) continue;
    }
    out.push(await decorate(conv, req.user));
  }
  res.json({ conversations: out });
});

router.post('/direct', requireAuth, async (req, res) => {
  const targetId = String(req.body.userId || '');
  if (!mongoose.isValidObjectId(targetId)) return res.status(400).json({ error: 'Pick someone to message.' });
  if (targetId === req.user._id.toString()) return res.status(400).json({ error: 'You cannot message yourself.' });
  const target = await User.findById(targetId);
  if (!target) return res.status(404).json({ error: 'That user does not exist.' });
  if ((req.user.blocked || []).some((id) => id.equals(target._id))) {
    return res.status(403).json({ error: 'You blocked this person. Unblock them in your profile first.' });
  }
  if ((target.blocked || []).some((id) => id.equals(req.user._id))) {
    return res.status(403).json({ error: 'You can no longer message this person.' });
  }

  const key = directKeyFor(req.user._id, target._id);
  let conv = await Conversation.findOne({ directKey: key });
  if (!conv) {
    conv = await Conversation.create({
      type: 'direct',
      directKey: key,
      createdBy: req.user._id,
      members: [{ user: req.user._id, role: 'owner' }, { user: target._id, role: 'member' }],
    });
    const io = req.app.get('io');
    if (io) {
      for (const memberId of [req.user._id.toString(), target._id.toString()]) {
        for (const sid of io.sockets.adapter.rooms.get(`user:${memberId}`) || []) {
          io.to(sid).emit('conversation:new', { conversationId: conv._id.toString() });
        }
      }
    }
  }
  res.json({ conversation: await decorate(conv, req.user) });
});

router.post('/group', requireAuth, async (req, res) => {
  const title = String(req.body.title || '').trim().slice(0, 60);
  const memberIds = Array.isArray(req.body.memberIds) ? req.body.memberIds.filter((id) => mongoose.isValidObjectId(id)) : [];
  if (!title) return res.status(400).json({ error: 'Give the group a name.' });
  if (memberIds.length < 1) return res.status(400).json({ error: 'Add at least one other person.' });

  const members = [{ user: req.user._id, role: 'owner' }];
  for (const id of memberIds) {
    if (id === req.user._id.toString()) continue;
    members.push({ user: id, role: 'member' });
  }
  const conv = await Conversation.create({ type: 'group', title, createdBy: req.user._id, members });
  await Message.create({
    conversation: conv._id,
    sender: req.user._id,
    type: 'system',
    text: `${req.user.displayName} created "${title}".`,
  });
  const io = req.app.get('io');
  if (io) {
    for (const m of members) {
      for (const sid of io.sockets.adapter.rooms.get(`user:${m.user.toString()}`) || []) {
        io.to(sid).emit('conversation:new', { conversationId: conv._id.toString() });
      }
    }
  }
  res.status(201).json({ conversation: await decorate(conv, req.user) });
});

router.get('/:id', requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'not found' });
  const conv = await Conversation.findById(req.params.id);
  if (!conv) return res.status(404).json({ error: 'not found' });
  if (!conv.members.some((m) => m.user.equals(req.user._id))) return res.status(403).json({ error: 'You are not in this conversation.' });
  res.json({ conversation: await decorate(conv, req.user) });
});

router.patch('/:id', requireAuth, async (req, res) => {
  const conv = await Conversation.findById(req.params.id);
  if (!conv) return res.status(404).json({ error: 'not found' });
  if (!conv.members.some((m) => m.user.equals(req.user._id))) return res.status(403).json({ error: 'You are not in this conversation.' });
  if (conv.type === 'group' && typeof req.body.title === 'string') {
    const title = req.body.title.trim().slice(0, 60);
    if (title) conv.title = title;
  }
  if (req.body.avatarId === null) conv.avatarId = null;
  if (typeof req.body.avatarId === 'string' && mongoose.isValidObjectId(req.body.avatarId)) {
    conv.avatarId = new mongoose.Types.ObjectId(req.body.avatarId);
  }
  await conv.save();
  res.json({ conversation: await decorate(conv, req.user) });
});

router.post('/:id/members', requireAuth, async (req, res) => {
  const conv = await Conversation.findById(req.params.id);
  if (!conv || conv.type !== 'group') return res.status(404).json({ error: 'not found' });
  if (!conv.members.some((m) => m.user.equals(req.user._id))) return res.status(403).json({ error: 'You are not in this conversation.' });
  const userId = String(req.body.userId || '');
  if (!mongoose.isValidObjectId(userId)) return res.status(400).json({ error: 'Pick someone to add.' });
  if (conv.members.some((m) => m.user.toString() === userId)) return res.status(409).json({ error: 'Already in this group.' });
  const user = await User.findById(userId);
  if (!user) return res.status(404).json({ error: 'That user does not exist.' });
  conv.members.push({ user: userId, role: 'member' });
  await conv.save();
  await Message.create({ conversation: conv._id, sender: req.user._id, type: 'system', text: `${req.user.displayName} added ${user.displayName}.` });
  res.json({ conversation: await decorate(conv, req.user) });
});

router.delete('/:id/members/:userId', requireAuth, async (req, res) => {
  const conv = await Conversation.findById(req.params.id);
  if (!conv || conv.type !== 'group') return res.status(404).json({ error: 'not found' });
  const me = conv.members.find((m) => m.user.equals(req.user._id));
  if (!me) return res.status(403).json({ error: 'You are not in this conversation.' });
  const target = conv.members.find((m) => m.user.toString() === req.params.userId);
  if (!target) return res.status(404).json({ error: 'Not a member.' });
  if (!target.user.equals(req.user._id) && me.role !== 'owner') return res.status(403).json({ error: 'Only the owner can remove people.' });
  conv.members = conv.members.filter((m) => !m.user.equals(target.user));
  await conv.save();
  res.json({ ok: true, conversation: await decorate(conv, req.user) });
});

router.get('/:id/messages', requireAuth, async (req, res) => {
  const conv = await Conversation.findById(req.params.id);
  if (!conv) return res.status(404).json({ error: 'not found' });
  if (!conv.members.some((m) => m.user.equals(req.user._id))) return res.status(403).json({ error: 'You are not in this conversation.' });

  const limit = Math.min(parseInt(req.query.limit || '40', 10) || 40, 100);
  const filter = { conversation: conv._id };
  if (req.query.before && mongoose.isValidObjectId(req.query.before)) {
    const anchor = await Message.findById(req.query.before);
    if (anchor) filter.createdAt = { $lt: anchor.createdAt };
  }
  const msgs = await Message.find(filter).sort({ createdAt: -1 }).limit(limit);
  res.json({ messages: msgs.reverse().map((m) => m.toWire()), hasMore: msgs.length === limit });
});

router.get('/:id/search', requireAuth, async (req, res) => {
  const conv = await Conversation.findById(req.params.id);
  if (!conv) return res.status(404).json({ error: 'not found' });
  if (!conv.members.some((m) => m.user.equals(req.user._id))) return res.status(403).json({ error: 'You are not in this conversation.' });
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ messages: [] });
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const msgs = await Message.find({ conversation: conv._id, text: rx }).sort({ createdAt: -1 }).limit(50);
  res.json({ messages: msgs.map((m) => m.toWire()) });
});

module.exports = { router, decorate, directKeyFor };
