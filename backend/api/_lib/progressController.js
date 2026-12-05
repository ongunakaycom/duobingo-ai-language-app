// api/progress/progressController.js
const Progress = require('../../models/Progress');

exports.getUserProgress = async (req, res) => {
  const userId = req.user.userId;
  const progress = await Progress.find({ userId }).populate('lessonId');
  res.json(progress);
};

exports.getLessonProgress = async (req, res) => {
  const userId = req.user.userId;
  const progress = await Progress.findOne({
    userId,
    completedLessons: req.params.lessonId,
  }).populate('lessonId');
  res.json(progress);
};

exports.updateProgress = async (req, res) => {
  const userId = req.user.userId;
  const { lessonId, completed, score } = req.body;

  const progress = await Progress.findOneAndUpdate(
    { userId, lessonId },
    { completed, score, lastAccessed: new Date() },
    { upsert: true, new: true }
  );

  res.json(progress);
};
