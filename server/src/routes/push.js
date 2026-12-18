const express = require('express');
const webpush = require('web-push');
const config = require('../config');
const { requireAuth } = require('../auth');

const router = express.Router();

const enabled = Boolean(config.vapid.publicKey && config.vapid.privateKey);
if (enabled) {
  webpush.setVapidDetails(config.vapid.subject, config.vapid.publicKey, config.vapid.privateKey);
}

router.get('/key', (req, res) => {
  res.json({ publicKey: enabled ? config.vapid.publicKey : null });
});

router.post('/subscribe', requireAuth, async (req, res) => {
  const sub = req.body || {};
  if (!sub.endpoint || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) {
    return res.status(400).json({ error: 'Invalid push subscription.' });
  }
  const user = req.user;
  user.pushSubscriptions = user.pushSubscriptions.filter((s) => s.endpoint !== sub.endpoint);
  user.pushSubscriptions.push({
    endpoint: sub.endpoint,
    keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
    platform: typeof sub.platform === 'string' ? sub.platform : 'web',
  });
  if (user.pushSubscriptions.length > 10) user.pushSubscriptions = user.pushSubscriptions.slice(-10);
  await user.save();
  res.json({ ok: true });
});

router.post('/unsubscribe', requireAuth, async (req, res) => {
  const endpoint = String(req.body.endpoint || '');
  req.user.pushSubscriptions = req.user.pushSubscriptions.filter((s) => s.endpoint !== endpoint);
  await req.user.save();
  res.json({ ok: true });
});

// Swappable so the smoke test can watch what would be sent without a push service.
let send = (subscription, body) => webpush.sendNotification(subscription, body);
function setSenderForTests(fn) { send = fn || ((subscription, body) => webpush.sendNotification(subscription, body)); }

async function notifyUser(user, payload) {
  if (!enabled || !user || !user.pushSubscriptions || !user.pushSubscriptions.length) return;
  const body = JSON.stringify(payload);
  const stale = [];
  for (const sub of user.pushSubscriptions) {
    try {
      await send({ endpoint: sub.endpoint, keys: sub.keys }, body);
    } catch (err) {
      if (err && (err.statusCode === 404 || err.statusCode === 410)) stale.push(sub.endpoint);
    }
  }
  if (stale.length) {
    await require('../models/User').updateOne(
      { _id: user._id },
      { $pull: { pushSubscriptions: { endpoint: { $in: stale } } } }
    );
  }
}

module.exports = { router, notifyUser, pushEnabled: enabled, setSenderForTests };
