const path = require('path');
const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const config = require('./config');
const db = require('./db');
const { attach } = require('./realtime');
const {
  requestId, securityHeaders, requestLogger, authEndpointRateLimit, jsonErrorHandler,
} = require('./middleware');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const conversationRoutes = require('./routes/conversations');
const messageRoutes = require('./routes/messages');
const mediaRoutes = require('./routes/media');
const pushRoutes = require('./routes/push');

const app = express();
const server = http.createServer(app);
const io = attach(server);
app.set('io', io);
app.disable('x-powered-by');
// Behind a single reverse proxy in production; needed for per-IP rate limits.
app.set('trust proxy', 1);

app.use(requestId);
app.use(securityHeaders);
app.use(requestLogger);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(jsonErrorHandler);

app.get('/api/health', (req, res) => {
  res.json({ ok: true, uptime: process.uptime(), version: require('../package.json').version });
});
app.get('/api/health/live', (req, res) => {
  res.json({ ok: true });
});
app.get('/api/health/ready', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({ ok: dbReady, db: dbReady });
});

app.get('/api/config', (req, res) => {
  res.json({
    vapidPublicKey: pushRoutes.pushEnabled ? config.vapid.publicKey : null,
    maxUploadBytes: config.maxUploadBytes,
  });
});

app.use('/api/auth', authEndpointRateLimit, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes.router);
app.use('/api/messages', messageRoutes.router);
app.use('/api/media', mediaRoutes);
app.use('/api/push', pushRoutes.router);

app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

// Play requires a public web resource for account deletion and a readable policy.
app.get('/privacy', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'privacy.html')));
app.get('/account-deletion', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'account-deletion.html')));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  return res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Unknown API routes: JSON 404 (not the SPA shell / HTML error page).
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'not found', code: 'not_found' });
});

app.use((err, req, res, next) => {
  if (process.env.NODE_ENV !== 'test') console.error('[error]', err && err.message);
  if (res.headersSent) return next(err);
  const status = err && err.status ? err.status : 500;
  return res.status(status).json({
    error: err && err.expose ? err.message : 'Something went wrong.',
    ...(status >= 500 ? { code: 'internal_error' } : {}),
  });
});

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[sendit] ${signal || 'shutdown'} received, closing...`);
  const force = setTimeout(() => {
    console.error('[sendit] graceful shutdown timed out, forcing exit');
    process.exit(1);
  }, 10000);
  force.unref();
  try {
    io.close();
    await new Promise((resolve) => {
      if (!server.listening) return resolve();
      return server.close(() => resolve());
    });
    await mongoose.disconnect();
    clearTimeout(force);
    console.log('[sendit] shutdown complete');
    process.exit(0);
  } catch (err) {
    console.error('[sendit] shutdown error', err && err.message);
    process.exit(1);
  }
}

async function start() {
  await db.connect();
  await new Promise((resolve) => {
    server.listen(config.port, () => {
      console.log(`[sendit] listening on :${config.port}`);
      resolve();
    });
  });
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
  return server;
}

if (require.main === module) {
  start().catch((err) => {
    console.error('[fatal]', err);
    process.exit(1);
  });
}

module.exports = { app, server, start, shutdown };
