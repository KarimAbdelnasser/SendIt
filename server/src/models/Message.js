const mongoose = require('mongoose');

const reactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  emoji: { type: String, required: true, maxlength: 32 },
  createdAt: { type: Date, default: Date.now },
}, { _id: false });

// Snapshot of the quoted message at send time: quotes survive edits/deletes.
const replySnapshotSchema = new mongoose.Schema({
  refId: { type: mongoose.Schema.Types.ObjectId, default: null },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  type: { type: String, default: 'text' },
  text: { type: String, default: '' },
  deleted: { type: Boolean, default: false },
}, { _id: false });

const messageSchema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['text', 'image', 'voice', 'system'], default: 'text' },
  text: { type: String, default: '', maxlength: 8000 },
  media: {
    id: { type: mongoose.Schema.Types.ObjectId, default: null },
    mime: String, size: Number, durationMs: Number, width: Number, height: Number, name: String,
  },
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
  replySnapshot: { type: replySnapshotSchema, default: null },
  deliveredTo: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  clientId: { type: String, default: null },
  // SendIt 3.0 additions (additive; old clients ignore them).
  deleted: { type: Boolean, default: false },
  deletedFor: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  editedAt: { type: Date, default: null },
  forwarded: { type: Boolean, default: false },
  pinned: { type: Boolean, default: false },
  pinnedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  pinnedAt: { type: Date, default: null },
  starredBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  reactions: { type: [reactionSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
});

messageSchema.index({ conversation: 1, createdAt: -1, _id: -1 });
messageSchema.index({ conversation: 1, pinned: 1, createdAt: -1 });
messageSchema.index({ starredBy: 1, createdAt: -1 });
messageSchema.index({ text: 'text' });

function aggregateReactions(reactions) {
  const byEmoji = new Map();
  for (const r of reactions || []) {
    if (!r || !r.emoji || !r.user) continue;
    if (!byEmoji.has(r.emoji)) byEmoji.set(r.emoji, []);
    byEmoji.get(r.emoji).push(r.user.toString());
  }
  return [...byEmoji.entries()]
    .map(([emoji, userIds]) => ({ emoji, count: userIds.length, userIds }))
    .sort((a, b) => b.count - a.count || a.emoji.localeCompare(b.emoji));
}
messageSchema.statics.aggregateReactions = aggregateReactions;

// meId optional: requesting user for starred/deletedForMe/myReaction.
messageSchema.methods.toWire = function toWire(meId) {
  const me = meId != null ? String(meId) : null;
  const deleted = !!this.deleted;
  let replyToId = null;
  let populatedReply = null;
  if (this.replyTo) {
    if (typeof this.replyTo === 'object' && this.replyTo._id) {
      populatedReply = this.replyTo;
      replyToId = this.replyTo._id.toString();
    } else replyToId = this.replyTo.toString();
  }
  let replyToMessage = null;
  const snap = this.replySnapshot;
  if (snap && (snap.refId || replyToId)) {
    replyToMessage = {
      id: snap.refId ? snap.refId.toString() : replyToId,
      senderId: snap.sender ? snap.sender.toString() : null,
      type: snap.type || 'text',
      text: snap.deleted ? '' : (snap.text || ''),
      deleted: !!snap.deleted,
    };
  } else if (populatedReply) {
    replyToMessage = {
      id: replyToId,
      senderId: populatedReply.sender ? populatedReply.sender.toString() : null,
      type: populatedReply.type || 'text',
      text: populatedReply.deleted ? '' : String(populatedReply.text || '').slice(0, 200),
      deleted: !!populatedReply.deleted,
    };
  }
  const mine = me ? (this.reactions || []).find((r) => r.user && r.user.toString() === me) : null;
  return {
    id: this._id.toString(),
    conversationId: this.conversation.toString(),
    senderId: this.sender.toString ? this.sender.toString() : this.sender,
    type: this.type,
    text: deleted ? '' : this.text,
    media: (!deleted && this.media && this.media.id) ? {
      url: `/api/media/${this.media.id.toString()}`,
      mime: this.media.mime, size: this.media.size, durationMs: this.media.durationMs,
      width: this.media.width, height: this.media.height, name: this.media.name,
    } : null,
    replyTo: replyToId,
    replyToMessage,
    reactions: aggregateReactions(this.reactions),
    myReaction: mine ? mine.emoji : null,
    editedAt: this.editedAt || null,
    deleted,
    deletedForMe: me ? (this.deletedFor || []).some((u) => u.toString() === me) : false,
    forwarded: !!this.forwarded,
    pinned: !!this.pinned,
    starred: me ? (this.starredBy || []).some((u) => u.toString() === me) : false,
    deliveredTo: (this.deliveredTo || []).map((u) => u.toString()),
    readBy: (this.readBy || []).map((u) => u.toString()),
    createdAt: this.createdAt,
    clientId: this.clientId,
  };
};

module.exports = mongoose.model('Message', messageSchema);
