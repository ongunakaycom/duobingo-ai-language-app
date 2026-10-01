// models/Lesson.js
const mongoose = require('mongoose');

// =============================
// Question Schema (nested)
// =============================
const QuestionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['multiple-choice', 'translation', 'match-pairs'],
      required: true,
    },
    question: { type: String, required: true },
    example: String,

    // multiple-choice için
    options: [
      {
        text: String,
        correct: Boolean,
      },
    ],

    // translation için
    correctAnswer: String,

    // match-pairs için
    pairs: [
      {
        english: String,
        spanish: String,
      },
    ],
  },
  { _id: false }
);

// =============================
// Vocabulary Schema (nested)
// =============================
const VocabularySchema = new mongoose.Schema(
  {
    english: String,
    spanish: String,
  },
  { _id: false }
);

// =============================
// Lesson Schema
// =============================
const LessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: String,
    order: { type: Number, default: 0, index: true }, // Ders sırası
    level: { type: Number, default: 1 }, // Zorluk seviyesi
    xpReward: { type: Number, default: 25 },
    gemReward: { type: Number, default: 10 },
    vocabulary: [VocabularySchema],
    questions: [QuestionSchema],
    tags: [String],
  },
  {
    timestamps: true,
    collection: 'lessons', // MongoDB'de koleksiyon adı
  }
);

// =============================
// Export (serverless idempotent)
// =============================
module.exports =
  mongoose.models.Lesson || mongoose.model('Lesson', LessonSchema, 'lessons');