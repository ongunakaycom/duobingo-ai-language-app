// middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const { findUserById, isVerifiedUser } = require('../services/auth/userLookup');

const authMiddleware = async (req, res, next) => {
  const token = req.headers?.['authorization']?.split(' ')[1];

  if (!token) {
    return res.status(403).json({ message: 'No token provided' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
  } catch {
    return res.status(401).json({ message: 'Invalid token' });
  }

  try {
    const user = await findUserById(decoded.userId);
    if (!user) {
      return res.status(401).json({ message: 'Invalid token' });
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

    req.user = { ...decoded, email: user.email, isEmailVerified: true };
    return next();
  } catch (error) {
    console.error('[auth] middleware lookup failed:', error.message);
    return res.status(500).json({ message: 'Authentication check failed' });
  }
};

module.exports = authMiddleware;
