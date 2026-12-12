const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { requireAuth } = require('../auth');
const { isValidId, asyncHandler, fail } = require('../middleware');
const presence = require('../presence');

const router = express.Router();
const h = asyncHandler;

// Validate + apply a partial settings object. Returns an error string or null.
function applySettings(user, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return 'Invalid settings.';
  if (!user.settings) user.settings = {};
  for (const key of ['lastSeen', 'online']) {
    if (input[key] !== undefined) {
      if (!['everyone', 'nobody'].includes(input[key])) return `${key} must be 'everyone' or 'nobody'.`;
      user.settings[key] = input[key];
    }
  }
  if (input.readReceipts !== undefined) {
    if (typeof input.readReceipts !== 'boolean') return 'readReceipts must be a boolean.';
    user.settings.readReceipts = input.readReceipts;
  }
  return null;
}

// If online visibility flips while connected, tell peers right away.
async function broadcastOnlineVisibility(req, before, after) {
  if (before.online === after.online) return;
  const io = req.app.get('io');
  if (!io || !presence.presenceOf(req.user._id.toString())) return;
  const convs = await Conversation.find({ 'members.user': req.user._id }).select('members');
  const peerIds = new Set();
  convs.forEach((c) => c.members.forEach((m) => peerIds.add(m.user.toString())));
  peerIds.delete(req.user._id.toString());
  const payload = after.online === 'nobody'
    ? { userId: req.user._id.toString(), online: false, lastSeenAt: after.lastSeen === 'nobody' ? null : new Date() }
    : { userId: req.user._id.toString(), online: true, lastSeenAt: after.lastSeen === 'nobody' ? null : new Date() };
  for (const peerId of peerIds) io.to(`user:${peerId}`).emit('presence', payload);
}

router.patch('/me/settings', requireAuth, h(async (req, res) => {
  const before = req.user.getSettings();
  const err = applySettings(req.user, req.body || {});
  if (err) return fail(res, 400, err, 'invalid_settings');
  await req.user.save();
  await broadcastOnlineVisibility(req, before, req.user.getSettings());
  return res.json({ user: req.user.toPublic(req.user._id) });
}));

router.patch('/me', requireAuth, h(async (req, res) => {
  const user = req.user;
  const body = req.body || {};
  if (typeof body.displayName === 'string') {
    const name = body.displayName.trim();
    if (name.length < 1 || name.length > 40) return fail(res, 400, 'Name must be 1-40 characters.', 'invalid_name');
    user.displayName = name;
  }
  // `about` is an alias of `bio`.
  if (typeof body.bio === 'string') user.bio = body.bio.slice(0, 200);
  else if (typeof body.about === 'string') user.bio = body.about.slice(0, 200);
  if (body.avatarId === null) user.avatarId = null;
  if (typeof body.avatarId === 'string' && isValidId(body.avatarId)) {
    user.avatarId = new mongoose.Types.ObjectId(body.avatarId);
  }
  if (typeof body.username === 'string' && body.username.toLowerCase() !== user.username) {
    const next = body.username.trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,24}$/.test(next)) return fail(res, 400, 'Username must be 3-24 characters: letters, numbers, dot or underscore.', 'invalid_username');
    const taken = await User.findOne({ username: next });
    if (taken) return fail(res, 409, 'That username is taken.', 'username_taken');
    user.username = next;
  }
  let before = null;
  if (body.settings !== undefined) {
    before = user.getSettings();
    const err = applySettings(user, body.settings);
    if (err) return fail(res, 400, err, 'invalid_settings');
  }
  await user.save();
  if (before) await broadcastOnlineVisibility(req, before, user.getSettings());
  return res.json({ user: user.toPublic(user._id) });
}));

router.get('/search', requireAuth, h(async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (q.length < 2) return res.json({ users: [] });
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const users = await User.find({
    _id: { $ne: req.user._id },
    $or: [{ username: rx }, { email: rx }, { displayName: rx }],
  }).limit(20);
  return res.json({ users: users.map((u) => u.toPublic(req.user._id)) });
}));

router.get('/:id', requireAuth, h(async (req, res) => {
  if (!isValidId(req.params.id)) return fail(res, 404, 'not found', 'not_found');
  const user = await User.findById(req.params.id);
  if (!user) return fail(res, 404, 'not found', 'not_found');
  return res.json({ user: user.toPublic(req.user._id) });
}));

// Google Play requires an in-app account deletion path.
router.delete('/me', requireAuth, h(async (req, res) => {
  const userId = req.user._id;
  const conversations = await Conversation.find({ 'members.user': userId });
  for (const conv of conversations) {
    const others = conv.members.filter((m) => !m.user.equals(userId));
    if (conv.type === 'group' && others.length > 0) {
      conv.members = others;
      await conv.save();
      await Message.create({
        conversation: conv._id,
        sender: userId,
        type: 'system',
        text: `${req.user.displayName} deleted their account.`,
      });
    } else {
      await Message.deleteMany({ conversation: conv._id });
      await conv.deleteOne();
    }
  }
  await Message.updateMany({ sender: userId }, { $set: { text: '', 'media.id': null, deleted: true } });
  await User.deleteOne({ _id: userId });
  return res.json({ ok: true });
}));

module.exports = router;
