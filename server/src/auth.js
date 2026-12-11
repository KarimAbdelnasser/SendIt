const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const config = require('./config');
const User = require('./models/User');

function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
}

function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

function signToken(user) {
  return jwt.sign({ sub: user._id.toString() }, config.jwtSecret, { expiresIn: config.tokenTtl });
}

function readToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  if (req.query && typeof req.query.token === 'string') return req.query.token.trim();
  return null;
}

async function userFromToken(token) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    return await User.findById(payload.sub);
  } catch (err) {
    return null;
  }
}

async function requireAuth(req, res, next) {
  const user = await userFromToken(readToken(req));
  if (!user) return res.status(401).json({ error: 'unauthorized' });
  req.user = user;
  return next();
}

module.exports = { hashPassword, verifyPassword, signToken, requireAuth, userFromToken, readToken };
