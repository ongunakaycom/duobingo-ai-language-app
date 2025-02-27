// api/protectedRoute.js
const express = require('express');
const authMiddleware = require('../middleware/authMiddleware'); // Ensure this is the correct path

const router = express.Router();

// Protected route that requires JWT token
router.get('/profile', authMiddleware, (req, res) => {
  res.json({ message: 'This is a protected route', user: req.user });
});

module.exports = router;
