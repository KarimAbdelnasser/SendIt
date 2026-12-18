const path = require('path');
const http = require('http');
const express = require('express');
const config = require('./config');
const db = require('./db');
const { attach } = require('./realtime');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const conversationRoutes = require('./routes/conversations');
const messageRoutes = require('./routes/messages');
const mediaRoutes = require('./routes/media');
const pushRoutes = require('./routes/push');
const reportRoutes = require('./routes/reports');

const app = express();
const server = http.createServer(app);
const io = attach(server);
app.set('io', io);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, uptime: process.uptime(), version: require('../package.json').version });
});

app.get('/api/config', (req, res) => {
  res.json({
    vapidPublicKey: pushRoutes.pushEnabled ? config.vapid.publicKey : null,
    maxUploadBytes: config.maxUploadBytes,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes.router);
app.use('/api/messages', messageRoutes.router);
app.use('/api/media', mediaRoutes);
app.use('/api/push', pushRoutes.router);
app.use('/api/reports', reportRoutes);

app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

// Play requires a public web resource for account deletion and a readable policy.
app.get('/privacy', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'privacy.html')));
app.get('/account-deletion', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'account-deletion.html')));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  return res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error('[error]', err && err.message);
  if (res.headersSent) return next(err);
  const status = err && err.status ? err.status : 500;
  res.status(status).json({ error: err && err.expose ? err.message : 'Something went wrong.' });
});

async function start() {
  await db.connect();
  server.listen(config.port, () => {
    console.log(`[sendit] listening on :${config.port}`);
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error('[fatal]', err);
    process.exit(1);
  });
}

module.exports = { app, server, start };
