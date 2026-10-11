// api/progress.js
const mongoose = require('mongoose');
const connectDB = require('./_lib/database');
const Progress = require('../models/Progress');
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
    const decoded = requireAuth(req, res);
    if (!decoded) return; // requireAuth already sent the response

    const userId = decoded.userId;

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
        progress = created.toObject();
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

      // Build atomic update payload
      const update = {
        $addToSet: { completedLessons: lessonId },
        $inc: {
          totalXP: xp,
          wordsLearned: words,
        },
        $set: {
          lastAccessed: new Date(),
        },
      };

      // Only set accuracy when it's a valid number.
      // NOTE: Do NOT rely on `setDefaultsOnInsert` for fields we also $set here,
      // otherwise MongoDB throws a conflict error on upsert.
      if (typeof accuracy === 'number' && !Number.isNaN(accuracy)) {
        update.$set.accuracy = accuracy;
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