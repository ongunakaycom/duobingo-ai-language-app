// api/progress.js
const mongoose = require('mongoose');
const connectDB = require('./_lib/database');
const Progress = require('../models/Progress');
const Lesson = require('../models/Lesson'); // ← CRITICAL: register Lesson model for populate()
const { requireAuth } = require('../middleware/requireAuth');

module.exports = async (req, res) => {
  // =============================
  // CORS
  // =============================
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    await connectDB();

    // =============================
    // Auth — /progress always requires a valid token
    // =============================
    const decoded = await requireAuth(req, res);
    if (!decoded) return; // requireAuth already sent the response

    const userId = decoded.userId;

    // Sanity check: token must carry a userId
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({ error: 'Invalid token payload: userId missing or malformed' });
    }

    // =============================
    // GET: Fetch user progress
    // =============================
    if (req.method === 'GET') {
      let progress = await Progress.findOne({ userId })
        .populate('completedLessons', 'title order')
        .lean();

      // Create an empty progress record if none exists yet
      if (!progress) {
        const created = await Progress.create({
          userId,
          completedLessons: [],
          totalXP: 0,
          streakDays: 0,
          accuracy: 0,
          wordsLearned: 0,
        });
        // Re-fetch with populate so the shape matches the existing-record branch
        progress = await Progress.findById(created._id)
          .populate('completedLessons', 'title order')
          .lean();
      }

      return res.status(200).json(progress);
    }

    // =============================
    // POST: Update progress
    // =============================
    if (req.method === 'POST') {
      const { lessonId, xp = 0, words = 0, accuracy } = req.body || {};

      // Basic validation
      if (!lessonId) {
        return res.status(400).json({ error: 'lessonId is required' });
      }

      // Ensure lessonId is a valid ObjectId (prevents CastError → 500)
      if (!mongoose.Types.ObjectId.isValid(lessonId)) {
        return res.status(400).json({
          error: 'Invalid lessonId format',
          received: lessonId,
        });
      }

      // Normalize numeric inputs (avoid NaN/Infinity leaking into $inc)
      const safeXP = Number.isFinite(Number(xp)) ? Number(xp) : 0;
      const safeWords = Number.isFinite(Number(words)) ? Number(words) : 0;

      // Build atomic update payload
      const update = {
        $addToSet: { completedLessons: new mongoose.Types.ObjectId(lessonId) },
        $inc: {
          totalXP: safeXP,
          wordsLearned: safeWords,
        },
        $set: {
          lastAccessed: new Date(),
        },
      };

      // Only set accuracy when it's a finite number.
      // NOTE: Avoid `setDefaultsOnInsert` here — it conflicts with $set on upsert.
      if (Number.isFinite(Number(accuracy))) {
        update.$set.accuracy = Number(accuracy);
      }

      const progress = await Progress.findOneAndUpdate(
        { userId },
        update,
        {
          upsert: true,
          new: true,
          runValidators: true,
        }
      ).lean();

      return res.status(200).json(progress);
    }

    // =============================
    // Unsupported method
    // =============================
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    // Detailed server-side log for debugging
    console.error('[progress] Root cause:', {
      name: e.name,
      message: e.message,
      code: e.code,
      errors: e.errors,
      body: req.body,
      stack: e.stack,
    });

    return res.status(500).json({
      error: 'Internal error',
      detail: e.message,
      name: e.name,
    });
  }
};