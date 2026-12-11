require('dotenv').config();
const crypto = require('crypto');

const publicUrl = (process.env.PUBLIC_URL || '').replace(/\/$/, '');

module.exports = {
  port: parseInt(process.env.PORT || '8080', 10),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sendit',
  jwtSecret: process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex'),
  publicUrl,
  tokenTtl: '30d',
  maxUploadBytes: 15 * 1024 * 1024,
  vapid: {
    publicKey: process.env.VAPID_PUBLIC_KEY || '',
    privateKey: process.env.VAPID_PRIVATE_KEY || '',
    subject: process.env.VAPID_SUBJECT || (publicUrl || 'mailto:no-reply@sendit.local'),
  },
};
