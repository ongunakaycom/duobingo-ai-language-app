// api/progress/progressRoutes.js
const express = require('express');
const router = express.Router();
const progressController = require('./progressController');
const authMiddleware = require('../../middleware/authMiddleware');

router.get('/', authMiddleware, progressController.getUserProgress);
router.get('/:lessonId', authMiddleware, progressController.getLessonProgress);
router.post('/:lessonId', authMiddleware, progressController.updateProgress);

module.exports = router;
