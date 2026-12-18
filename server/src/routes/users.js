const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { requireAuth } = require('../auth');

const router = express.Router();

router.patch('/me', requireAuth, async (req, res) => {
  const user = req.user;
  if (typeof req.body.displayName === 'string') {
    const name = req.body.displayName.trim();
    if (name.length < 1 || name.length > 40) return res.status(400).json({ error: 'Name must be 1-40 characters.' });
    user.displayName = name;
  }
  if (typeof req.body.bio === 'string') user.bio = req.body.bio.slice(0, 200);
  if (req.body.avatarId === null) user.avatarId = null;
  if (typeof req.body.avatarId === 'string' && mongoose.isValidObjectId(req.body.avatarId)) {
    user.avatarId = new mongoose.Types.ObjectId(req.body.avatarId);
  }
  if (typeof req.body.username === 'string' && req.body.username.toLowerCase() !== user.username) {
    const next = req.body.username.trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,24}$/.test(next)) return res.status(400).json({ error: 'Username must be 3-24 characters: letters, numbers, dot or underscore.' });
    const taken = await User.findOne({ username: next });
    if (taken) return res.status(409).json({ error: 'That username is taken.' });
    user.username = next;
  }
  await user.save();
  res.json({ user: user.toPublic() });
});

router.get('/search', requireAuth, async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (q.length < 2) return res.json({ users: [] });
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  // A block hides both people from each other's search, the way Messenger does.
  const hidden = (req.user.blocked || []).map((id) => id.toString());
  const blockedMe = await User.find({ blocked: req.user._id }).select('_id');
  for (const u of blockedMe) hidden.push(u._id.toString());
  const users = await User.find({
    _id: { $ne: req.user._id, $nin: hidden },
    $or: [{ username: rx }, { email: rx }, { displayName: rx }],
  }).limit(20);
  res.json({ users: users.map((u) => u.toPublic()) });
});

// Blocked people, newest block last. Declared before /:id so it is not read as an id.
router.get('/blocked', requireAuth, async (req, res) => {
  const users = await User.find({ _id: { $in: req.user.blocked || [] } });
  res.json({ users: users.map((u) => u.toPublic()) });
});

router.post('/:id/block', requireAuth, async (req, res) => {
  const id = req.params.id;
  if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'not found' });
  if (id === req.user._id.toString()) return res.status(400).json({ error: 'You cannot block yourself.' });
  const target = await User.findById(id);
  if (!target) return res.status(404).json({ error: 'That user does not exist.' });
  await User.updateOne({ _id: req.user._id }, { $addToSet: { blocked: target._id } });
  res.json({ ok: true, blocked: true, user: target.toPublic() });
});

router.delete('/:id/block', requireAuth, async (req, res) => {
  const id = req.params.id;
  if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'not found' });
  await User.updateOne({ _id: req.user._id }, { $pull: { blocked: new mongoose.Types.ObjectId(id) } });
  res.json({ ok: true, blocked: false });
});

router.get('/:id', requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'not found' });
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'not found' });
  res.json({ user: user.toPublic() });
});

// Google Play requires an in-app account deletion path.
router.delete('/me', requireAuth, async (req, res) => {
  const userId = req.user._id;
  const conversations = await Conversation.find({ 'members.user': userId });
  for (const conv of conversations) {
    const others = conv.members.filter((m) => !m.user.equals(userId));
    if (conv.type === 'group' && others.length > 0) {
      conv.members = others;
      conv.title = conv.title;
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
  await Message.updateMany({ sender: userId }, { $set: { text: '', 'media.id': null } });
  await User.deleteOne({ _id: userId });
  res.json({ ok: true });
});

module.exports = router;
