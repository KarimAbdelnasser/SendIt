const mongoose = require('mongoose');

const pushSubSchema = new mongoose.Schema({
  endpoint: { type: String, required: true },
  keys: { p256dh: String, auth: String },
  platform: { type: String, default: 'web' },
  createdAt: { type: Date, default: Date.now },
}, { _id: false });

const settingsSchema = new mongoose.Schema({
  lastSeen: { type: String, enum: ['everyone', 'nobody'], default: 'everyone' },
  online: { type: String, enum: ['everyone', 'nobody'], default: 'everyone' },
  readReceipts: { type: Boolean, default: true },
}, { _id: false });

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  username: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  displayName: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true },
  bio: { type: String, default: '', maxlength: 200 },
  avatarId: { type: mongoose.Schema.Types.ObjectId, default: null },
  lastSeenAt: { type: Date, default: Date.now },
  settings: { type: settingsSchema, default: () => ({}) },
  pushSubscriptions: { type: [pushSubSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
}, { toJSON: { virtuals: true } });

userSchema.methods.getSettings = function getSettings() {
  const s = this.settings || {};
  return {
    lastSeen: s.lastSeen === 'nobody' ? 'nobody' : 'everyone',
    online: s.online === 'nobody' ? 'nobody' : 'everyone',
    readReceipts: s.readReceipts !== false,
  };
};

// viewerId matching this user => settings included, lastSeenAt always shown.
// Otherwise settings omitted; lastSeenAt null when lastSeen='nobody'.
userSchema.methods.toPublic = function toPublic(viewerId) {
  const isSelf = viewerId != null && String(viewerId) === this._id.toString();
  const settings = this.getSettings();
  const out = {
    id: this._id.toString(),
    username: this.username,
    displayName: this.displayName,
    bio: this.bio,
    about: this.bio,
    avatarUrl: this.avatarId ? `/api/media/${this.avatarId.toString()}` : null,
    lastSeenAt: (!isSelf && settings.lastSeen === 'nobody') ? null : this.lastSeenAt,
  };
  if (isSelf) out.settings = settings;
  return out;
};

module.exports = mongoose.model('User', userSchema);
