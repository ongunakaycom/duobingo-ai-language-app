const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { findUserById, isVerifiedUser } = require('../services/auth/userLookup');

const router = express.Router();

// Middleware to protect routes — also blocks unverified accounts.
async function authenticateToken(req, res, next) {
  const token = req.header('Authorization')?.replace('Bearer ', ''); // Expect token as "Bearer <token>"

  if (!token) {
    return res.status(401).json({ message: 'Access denied, no token provided.' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
  } catch {
    return res.status(400).json({ message: 'Invalid or expired token.' });
  }

  try {
    const user = await findUserById(decoded.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (!isVerifiedUser(user)) {
      return res.status(403).json({
        error: 'EMAIL_NOT_VERIFIED',
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email address before continuing.',
        email: user.email,
        requiresEmailVerification: true,
      });
    }

    req.user = { ...decoded, isEmailVerified: true };
    return next();
  } catch (error) {
    return res.status(500).json({ message: 'Server error.' });
  }
}

// Example of a protected route
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password'); // Exclude password from the response
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.status(200).json({ user });
  } catch {
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
