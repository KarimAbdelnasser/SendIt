const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['owner', 'member'], default: 'member' },
  joinedAt: { type: Date, default: Date.now },
  lastReadAt: { type: Date, default: null },
  // Per-user conversation state (SendIt 3.0), additive.
  archivedAt: { type: Date, default: null },
  mutedUntil: { type: Date, default: null },
  pinnedAt: { type: Date, default: null },
  markedUnread: { type: Boolean, default: false },
  clearedAt: { type: Date, default: null },
}, { _id: false });

const lastMessageSchema = new mongoose.Schema({
  text: { type: String, default: '' },
  type: { type: String, default: 'text' },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  at: { type: Date },
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  type: { type: String, enum: ['direct', 'group'], required: true },
  title: { type: String, default: '' },
  avatarId: { type: mongoose.Schema.Types.ObjectId, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  members: { type: [memberSchema], default: [] },
  lastMessageAt: { type: Date, default: null, index: true },
  lastMessage: { type: lastMessageSchema, default: null },
  directKey: { type: String, unique: true, sparse: true },
  createdAt: { type: Date, default: Date.now },
});

conversationSchema.index({ 'members.user': 1, lastMessageAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
