// models/Progress.js
const mongoose = require('mongoose');

const ProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, // 1 kullanıcı = 1 progress kaydı
      index: true,
    },

    // Tamamlanan dersler (Lesson _id'leri)
    completedLessons: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Lesson',
      },
    ],

    // İstatistikler
    totalXP: { type: Number, default: 0 },
    streakDays: { type: Number, default: 0 },
    accuracy: { type: Number, default: 0 }, // 0-100 arası yüzde
    wordsLearned: { type: Number, default: 0 },

    // Meta
    lastAccessed: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    collection: 'progress',
  }
);

// =============================
// Export (serverless idempotent)
// =============================
module.exports =
  mongoose.models.Progress ||
  mongoose.model('Progress', ProgressSchema, 'progress');