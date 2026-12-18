const mongoose = require('mongoose');

/**
 * A user's report about a person or a conversation. Kept as its own record so the
 * reports are reviewable without digging through messages, which is what Google Play
 * expects an app with user content to be able to show.
 */
const reportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  reportedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', default: null },
  message: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
  reason: {
    type: String,
    enum: ['spam', 'harassment', 'hate', 'nudity', 'violence', 'impersonation', 'other'],
    default: 'other',
  },
  note: { type: String, default: '', maxlength: 500 },
  status: { type: String, enum: ['open', 'reviewed', 'actioned'], default: 'open', index: true },
  createdAt: { type: Date, default: Date.now },
});

reportSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Report', reportSchema);
