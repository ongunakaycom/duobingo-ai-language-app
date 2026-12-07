// api/lessons.js
const connectDB = require('./_lib/database');
const Lesson = require('../models/Lesson');
const { optionalAuth } = require('../middleware/requireAuth');

module.exports = async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await connectDB();

    // Opsiyonel auth — giriş yapmamış kullanıcı da liste görebilir
    const decoded = await optionalAuth(req);
    const userId = decoded?.userId || null;

    const { lessonId } = req.query;

    // =============================
    // TEK DERS: ?lessonId=xxx
    // =============================
    if (lessonId) {
      const lesson = await Lesson.findById(lessonId).lean();
      if (!lesson) {
        return res.status(404).json({ error: 'Lesson not found' });
      }
      return res.status(200).json(lesson);
    }

    // =============================
    // TÜM DERSLER: /api/lessons
    // =============================
    const lessons = await Lesson.find()
      .select('title description order level xpReward gemReward')
      .sort({ order: 1 })
      .lean();

    return res.status(200).json(lessons);
  } catch (e) {
    console.error('[lessons] error:', e);
    return res.status(500).json({
      error: 'Internal error',
      detail: e.message,
    });
  }
};