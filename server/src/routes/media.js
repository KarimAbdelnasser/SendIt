const express = require('express');
const multer = require('multer');
const mongoose = require('mongoose');
const { Readable } = require('stream');
const { requireAuth, readToken, userFromToken } = require('../auth');
const { getBucket } = require('../db');
const config = require('../config');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadBytes },
});

const ALLOWED = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac', 'audio/wav', 'audio/x-m4a',
  'video/webm',
]);

router.post('/', requireAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
    const mime = req.file.mimetype || 'application/octet-stream';
    if (!ALLOWED.has(mime)) return res.status(415).json({ error: `Unsupported file type: ${mime}` });

    const bucket = getBucket();
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const uploadStream = bucket.openUploadStream(filename, { contentType: mime });
    await new Promise((resolve, reject) => {
      Readable.from(req.file.buffer).pipe(uploadStream).on('finish', resolve).on('error', reject);
    });
    res.status(201).json({
      id: uploadStream.id.toString(),
      url: `/api/media/${uploadStream.id.toString()}`,
      mime,
      size: req.file.size,
    });
  } catch (err) {
    console.error('[media/upload]', err);
    res.status(500).json({ error: 'Upload failed.' });
  }
});

// Media URLs are signed-in-only but the token may arrive as ?token= so <img>/<audio> tags work.
router.get('/:id', async (req, res) => {
  const user = await userFromToken(readToken(req));
  if (!user) return res.status(401).json({ error: 'unauthorized' });
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();

  const bucket = getBucket();
  const _id = new mongoose.Types.ObjectId(req.params.id);
  const files = await bucket.find({ _id }).toArray();
  if (!files.length) return res.status(404).end();
  const file = files[0];
  res.set('Content-Type', file.contentType || 'application/octet-stream');
  res.set('Cache-Control', 'private, max-age=31536000, immutable');
  if (file.length) res.set('Content-Length', String(file.length));
  bucket.openDownloadStream(_id).on('error', () => res.status(404).end()).pipe(res);
});

module.exports = router;
