const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['text', 'image', 'voice', 'system'], default: 'text' },
  text: { type: String, default: '', maxlength: 8000 },
  media: {
    id: { type: mongoose.Schema.Types.ObjectId, default: null },
    mime: String,
    size: Number,
    durationMs: Number,
    width: Number,
    height: Number,
    name: String,
  },
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
  deliveredTo: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  clientId: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
});

messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ text: 'text' });

messageSchema.methods.toWire = function toWire() {
  return {
    id: this._id.toString(),
    conversationId: this.conversation.toString(),
    senderId: this.sender.toString ? this.sender.toString() : this.sender,
    type: this.type,
    text: this.text,
    media: this.media && this.media.id ? {
      url: `/api/media/${this.media.id.toString()}`,
      mime: this.media.mime,
      size: this.media.size,
      durationMs: this.media.durationMs,
      width: this.media.width,
      height: this.media.height,
      name: this.media.name,
    } : null,
    replyTo: this.replyTo ? this.replyTo.toString() : null,
    deliveredTo: (this.deliveredTo || []).map((u) => u.toString()),
    readBy: (this.readBy || []).map((u) => u.toString()),
    createdAt: this.createdAt,
    clientId: this.clientId,
  };
};

module.exports = mongoose.model('Message', messageSchema);
