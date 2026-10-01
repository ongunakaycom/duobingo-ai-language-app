// api/progress.js
const connectDB = require('./_lib/database');
const Progress = require('../models/Progress');
const { requireAuth } = require('../middleware/requireAuth');

module.exports = async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    await connectDB();

    // Progress endpoint'i KESİNLİKLE auth gerektirir
    const decoded = requireAuth(req, res);
    if (!decoded) return; // requireAuth zaten response gönderdi

    const userId = decoded.userId;

    // =============================
    // GET: Kullanıcının ilerlemesi
    // =============================
    if (req.method === 'GET') {
      let progress = await Progress.findOne({ userId })
        .populate('completedLessons', 'title order')
        .lean();

      // Yoksa boş bir kayıt oluştur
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
    // POST: İlerleme güncelle
    // =============================
    if (req.method === 'POST') {
      const { lessonId, xp = 0, words = 0, accuracy } = req.body || {};

      if (!lessonId) {
        return res.status(400).json({ error: 'lessonId is required' });
      }

      // Update payload'ı hazırla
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

      // accuracy verildiyse set et
      if (typeof accuracy === 'number') {
        update.$set.accuracy = accuracy;
      }

      const progress = await Progress.findOneAndUpdate(
        { userId },
        update,
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ).lean();

      return res.status(200).json(progress);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error('[progress] error:', e);
    return res.status(500).json({
      error: 'Internal error',
      detail: e.message,
    });
  }
};