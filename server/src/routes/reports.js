const express = require('express');
const mongoose = require('mongoose');
const Report = require('../models/Report');
const Conversation = require('../models/Conversation');
const { requireAuth } = require('../auth');
const config = require('../config');

const router = express.Router();

const REASONS = ['spam', 'harassment', 'hate', 'nudity', 'violence', 'impersonation', 'other'];

/**
 * A report is a record, not a punishment: it names the person or the conversation, why,
 * and what was said, and it is kept where the owner of the app can read it. Blocking is
 * the separate, immediate action.
 */
router.post('/', requireAuth, async (req, res) => {
  const body = req.body || {};
  const reason = REASONS.includes(body.reason) ? body.reason : 'other';
  const note = String(body.note || '').slice(0, 500);
  const doc = { reporter: req.user._id, reason, note };

  if (typeof body.userId === 'string' && mongoose.isValidObjectId(body.userId) && body.userId !== req.user._id.toString()) {
    doc.reportedUser = new mongoose.Types.ObjectId(body.userId);
  }
  if (typeof body.conversationId === 'string' && mongoose.isValidObjectId(body.conversationId)) {
    const conv = await Conversation.findById(body.conversationId);
    if (!conv) return res.status(404).json({ error: 'not found' });
    if (!conv.members.some((m) => m.user.equals(req.user._id))) {
      return res.status(403).json({ error: 'You are not in this conversation.' });
    }
    doc.conversation = conv._id;
    if (!doc.reportedUser && conv.type === 'direct') {
      const other = conv.members.find((m) => !m.user.equals(req.user._id));
      if (other) doc.reportedUser = other.user;
    }
  }
  if (typeof body.messageId === 'string' && mongoose.isValidObjectId(body.messageId)) {
    doc.message = new mongoose.Types.ObjectId(body.messageId);
  }
  if (!doc.reportedUser && !doc.conversation) return res.status(400).json({ error: 'Nothing to report.' });

  // One report per target per day, so a second tap does not fill the queue with copies.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const existing = await Report.findOne({
    reporter: req.user._id,
    reportedUser: doc.reportedUser || null,
    conversation: doc.conversation || null,
    createdAt: { $gte: since },
  });
  if (existing) return res.json({ ok: true, reportId: existing._id.toString(), duplicate: true });

  const report = await Report.create(doc);
  res.status(201).json({ ok: true, reportId: report._id.toString() });
});

// What you sent, so a report is not a message into the dark.
router.get('/mine', requireAuth, async (req, res) => {
  const reports = await Report.find({ reporter: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('reportedUser', 'displayName username');
  res.json({
    reports: reports.map((r) => ({
      id: r._id.toString(),
      reason: r.reason,
      note: r.note,
      status: r.status,
      createdAt: r.createdAt,
      reportedUser: r.reportedUser
        ? { id: r.reportedUser._id.toString(), displayName: r.reportedUser.displayName, username: r.reportedUser.username }
        : null,
      conversationId: r.conversation ? r.conversation.toString() : null,
    })),
  });
});

// The owner's review queue. Only the address in SENDIT_ADMIN_EMAIL can read it.
router.get('/', requireAuth, async (req, res) => {
  if (!config.adminEmail || req.user.email !== config.adminEmail) {
    return res.status(403).json({ error: 'Not available.' });
  }
  const reports = await Report.find({})
    .sort({ createdAt: -1 })
    .limit(200)
    .populate('reporter', 'displayName username email')
    .populate('reportedUser', 'displayName username email');
  res.json({ reports });
});

router.patch('/:id', requireAuth, async (req, res) => {
  if (!config.adminEmail || req.user.email !== config.adminEmail) {
    return res.status(403).json({ error: 'Not available.' });
  }
  const status = ['open', 'reviewed', 'actioned'].includes(req.body.status) ? req.body.status : null;
  if (!status) return res.status(400).json({ error: 'Pick open, reviewed or actioned.' });
  const report = await Report.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!report) return res.status(404).json({ error: 'not found' });
  res.json({ ok: true, report });
});

module.exports = router;
