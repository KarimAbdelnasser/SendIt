const mongoose = require('mongoose');

const pushSubSchema = new mongoose.Schema({
  endpoint: { type: String, required: true },
  keys: { p256dh: String, auth: String },
  platform: { type: String, default: 'web' },
  createdAt: { type: Date, default: Date.now },
}, { _id: false });

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  username: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  displayName: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true },
  bio: { type: String, default: '', maxlength: 200 },
  avatarId: { type: mongoose.Schema.Types.ObjectId, default: null },
  lastSeenAt: { type: Date, default: Date.now },
  pushSubscriptions: { type: [pushSubSchema], default: [] },
  // People this user has blocked. One-way: it stops direct messages from them.
  blocked: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now },
}, { toJSON: { virtuals: true } });

userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    username: this.username,
    displayName: this.displayName,
    bio: this.bio,
    avatarUrl: this.avatarId ? `/api/media/${this.avatarId.toString()}` : null,
    lastSeenAt: this.lastSeenAt,
  };
};

module.exports = mongoose.model('User', userSchema);
