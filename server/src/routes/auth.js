const express = require('express');
const User = require('../models/User');
const { hashPassword, verifyPassword, signToken, requireAuth } = require('../auth');

const router = express.Router();

const USERNAME_RE = /^[a-z0-9_.]{3,24}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

router.post('/register', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const username = String(req.body.username || '').trim().toLowerCase();
    const displayName = String(req.body.displayName || '').trim();
    const password = String(req.body.password || '');

    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (!USERNAME_RE.test(username)) return res.status(400).json({ error: 'Username must be 3-24 characters: letters, numbers, dot or underscore.' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    if (displayName.length < 1 || displayName.length > 40) return res.status(400).json({ error: 'Name must be 1-40 characters.' });

    const clash = await User.findOne({ $or: [{ email }, { username }] });
    if (clash) {
      return res.status(409).json({ error: clash.email === email ? 'That email is already registered.' : 'That username is taken.' });
    }

    const user = await User.create({
      email,
      username,
      displayName,
      passwordHash: await hashPassword(password),
    });

    return res.status(201).json({ token: signToken(user), user: user.toPublic(user._id) });
  } catch (err) {
    if (err && err.code === 11000) return res.status(409).json({ error: 'That email or username is already registered.' });
    console.error('[auth/register]', err);
    return res.status(500).json({ error: 'Could not create the account.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const identifier = String(req.body.identifier || req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!identifier || !password) return res.status(400).json({ error: 'Enter your email or username and password.' });

    const user = await User.findOne(identifier.includes('@') ? { email: identifier } : { username: identifier });
    if (!user) return res.status(401).json({ error: 'Wrong email or password.' });

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Wrong email or password.' });

    user.lastSeenAt = new Date();
    await user.save();
    return res.json({ token: signToken(user), user: user.toPublic(user._id) });
  } catch (err) {
    console.error('[auth/login]', err);
    return res.status(500).json({ error: 'Could not sign in.' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toPublic(req.user._id) });
});

router.post('/password', requireAuth, async (req, res) => {
  const current = String((req.body||{}).currentPassword || '');
  const next = String((req.body||{}).newPassword || '');
  if (next.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  const ok = await verifyPassword(current, req.user.passwordHash);
  if (!ok) return res.status(401).json({ error: 'Current password is wrong.' });
  req.user.passwordHash = await hashPassword(next);
  await req.user.save();
  res.json({ ok: true });
});

module.exports = router;
