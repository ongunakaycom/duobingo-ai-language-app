// api/lessons/lessonRoutes.js
const express = require('express');
const router = express.Router();
const lessonController = require('./lessonController');
const authMiddleware = require('../../middleware/authMiddleware');

// Public: get all lessons
router.get('/', authMiddleware, lessonController.getAllLessons);

// Public: get lesson by ID
router.get('/:id', authMiddleware, lessonController.getLessonById);

// Admin-only routes (example, you can add isAdmin check in controller)
router.post('/', authMiddleware, lessonController.createLesson);
router.put('/:id', authMiddleware, lessonController.updateLesson);
router.delete('/:id', authMiddleware, lessonController.deleteLesson);

module.exports = router;
