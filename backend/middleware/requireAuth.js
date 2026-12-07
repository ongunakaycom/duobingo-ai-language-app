// middleware/requireAuth.js
//
// Verification is enforced against the database on every request, not just in
// the JWT claims. A token minted before verification (or after an account is
// manually disabled) can therefore never reach a protected route.
const jwt = require('jsonwebtoken');
const { findUserById, isVerifiedUser } = require('../services/auth/userLookup');

function getBearerToken(req) {
  const header = req.headers?.['authorization'] || req.headers?.['Authorization'];
  return header?.split(' ')[1];
}

function sendEmailNotVerified(res, email) {
  res.status(403).json({
    error: 'EMAIL_NOT_VERIFIED',
    code: 'EMAIL_NOT_VERIFIED',
    message: 'Please verify your email address before continuing.',
    email: email || undefined,
    requiresEmailVerification: true,
  });
}

async function requireAuth(req, res) {
  const token = getBearerToken(req);

  if (!token) {
    res.status(403).json({ message: 'No token provided' });
    return null;
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
  } catch {
    res.status(401).json({ message: 'Invalid token' });
    return null;
  }

  let user;
  try {
    user = await findUserById(decoded.userId);
  } catch (error) {
    console.error('[auth] user lookup failed:', error.message);
    res.status(500).json({ message: 'Authentication check failed' });
    return null;
  }

  if (!user) {
    res.status(401).json({ message: 'Invalid token' });
    return null;
  }

  if (!isVerifiedUser(user)) {
    sendEmailNotVerified(res, user.email);
    return null;
  }

  return { ...decoded, email: user.email, isEmailVerified: true };
}

async function optionalAuth(req) {
  const token = getBearerToken(req);
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    const user = await findUserById(decoded.userId);
    if (!isVerifiedUser(user)) return null;
    return { ...decoded, email: user.email, isEmailVerified: true };
  } catch {
    return null;
  }
}

module.exports = { requireAuth, optionalAuth };
