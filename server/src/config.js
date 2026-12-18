require('dotenv').config();
const crypto = require('crypto');

const publicUrl = (process.env.PUBLIC_URL || '').replace(/\/$/, '');

// The production database password is never stored in the repo or in a file:
// it arrives as its own environment variable and the URI is assembled here.
function mongoUriFromEnv() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const host = process.env.MONGODB_HOST;
  const user = process.env.MONGODB_USER;
  const pass = process.env.MONGODB_PASS;
  if (host && user && pass) {
    return `mongodb+srv://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}/sendit?retryWrites=true&w=majority`;
  }
  return 'mongodb://127.0.0.1:27017/sendit';
}

module.exports = {
  port: parseInt(process.env.PORT || '8080', 10),
  mongoUri: mongoUriFromEnv(),
  jwtSecret: process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex'),
  publicUrl,
  tokenTtl: '30d',
  maxUploadBytes: 15 * 1024 * 1024,
  // The address that may read the report queue. Unset means the queue stays closed.
  adminEmail: (process.env.SENDIT_ADMIN_EMAIL || '').trim().toLowerCase(),
  vapid: {
    publicKey: process.env.VAPID_PUBLIC_KEY || '',
    privateKey: process.env.VAPID_PRIVATE_KEY || '',
    subject: process.env.VAPID_SUBJECT || (publicUrl || 'mailto:no-reply@sendit.local'),
  },
};
