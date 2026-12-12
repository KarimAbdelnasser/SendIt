const crypto = require('crypto');
const mongoose = require('mongoose');

// --- Validation helpers -----------------------------------------------------
function isValidId(value) {
  return typeof value === 'string' && mongoose.isValidObjectId(value);
}

// Wrap an async route handler so rejections reach the error handler
// (Express 4 does not catch async errors by itself).
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function fail(res, status, error, code) {
  const body = { error };
  if (code) body.code = code;
  return res.status(status).json(body);
}

// --- Request id -------------------------------------------------------------
// Echoes a sane inbound X-Request-Id or mints one; also stamps requestId
// into every JSON error body so clients can quote it in bug reports.
function requestId(req, res, next) {
  const inbound = req.headers['x-request-id'];
  req.id = (typeof inbound === 'string' && /^[A-Za-z0-9._-]{1,128}$/.test(inbound))
    ? inbound
    : crypto.randomUUID();
  req.requestId = req.id;
  res.set('X-Request-Id', req.id);
  const json = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 400 && body && typeof body === 'object' && body.error && !body.requestId) {
      body = { ...body, requestId: req.id };
    }
    return json(body);
  };
  next();
}

// --- Security headers -------------------------------------------------------
// CSP is permissive-but-real: the vanilla client uses same-origin scripts
// (incl. /socket.io/socket.io.js), Google Fonts, blob:/data: media previews
// and a service worker; inline style/script are allowed so static pages with
// inline blocks keep working. Everything else is locked to 'self'.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "connect-src 'self' ws: wss:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

function securityHeaders(req, res, next) {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'SAMEORIGIN');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.set('Permissions-Policy', 'camera=(), geolocation=(), payment=(), usb=()');
  res.set('Content-Security-Policy', CSP);
  res.set('Cross-Origin-Opener-Policy', 'same-origin');
  next();
}

// --- Structured request log -------------------------------------------------
function requestLogger(req, res, next) {
  if (process.env.NODE_ENV === 'test') return next();
  const started = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    console.log(JSON.stringify({
      ts: new Date().toISOString(),
      method: req.method,
      path: req.originalUrl ? req.originalUrl.split('?')[0] : req.path,
      status: res.statusCode,
      ms: Math.round(ms * 10) / 10,
      requestId: req.id || null,
    }));
  });
  return next();
}

// --- In-memory rate limiter -------------------------------------------------
// Fixed window per key. Single-process only (fine for this deployment);
// buckets are pruned opportunistically so the map cannot grow unbounded.
function rateLimit({ windowMs, max, keyGenerator, message }) {
  const buckets = new Map(); // key -> { count, resetAt }
  let lastPrune = Date.now();
  return (req, res, next) => {
    const now = Date.now();
    if (now - lastPrune > windowMs) {
      lastPrune = now;
      for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
    }
    const key = keyGenerator ? keyGenerator(req) : (req.ip || 'unknown');
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    res.set('RateLimit-Limit', String(max));
    res.set('RateLimit-Remaining', String(Math.max(0, max - bucket.count)));
    res.set('RateLimit-Reset', String(Math.ceil((bucket.resetAt - now) / 1000)));
    if (bucket.count > max) {
      res.set('Retry-After', String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))));
      return fail(res, 429, message || 'Too many requests. Please slow down.', 'rate_limited');
    }
    return next();
  };
}

// Auth abuse guard: 20 attempts / 15 min / IP on credential endpoints only
// (GET /me etc. are not throttled so normal clients never trip this).
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyGenerator: (req) => `auth:${req.ip || 'unknown'}`,
  message: 'Too many attempts. Please try again later.',
});
function authEndpointRateLimit(req, res, next) {
  const guarded = req.method === 'POST' && ['/register', '/login', '/password'].includes(req.path);
  if (!guarded) return next();
  return authRateLimit(req, res, next);
}

// Message send guard: 120 / min / user (falls back to IP pre-auth).
const messageRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  keyGenerator: (req) => `msg:${req.user ? req.user._id.toString() : (req.ip || 'unknown')}`,
  message: 'You are sending messages too quickly.',
});

// JSON body parse failures -> clean 400 instead of Express' HTML/stack.
function jsonErrorHandler(err, req, res, next) {
  const isParseError = err && (err.type === 'entity.parse.failed'
    || (err instanceof SyntaxError && err.status === 400 && 'body' in err));
  if (isParseError) return fail(res, 400, 'Invalid JSON body.', 'invalid_json');
  if (err && err.type === 'entity.too.large') return fail(res, 413, 'Request body too large.', 'body_too_large');
  return next(err);
}

module.exports = {
  isValidId,
  asyncHandler,
  fail,
  requestId,
  securityHeaders,
  requestLogger,
  rateLimit,
  authEndpointRateLimit,
  messageRateLimit,
  jsonErrorHandler,
};
