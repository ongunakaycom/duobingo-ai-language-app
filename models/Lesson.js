// models/Lesson.js
const mongoose = require('mongoose');

const LessonSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  content: [
    {
      type: { type: String, enum: ['text', 'audio', 'image', 'quiz'], required: true },
      data: mongoose.Schema.Types.Mixed, // flexible content storage
    },
  ],
  level: Number,
  tags: [String],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Lesson', LessonSchema);
