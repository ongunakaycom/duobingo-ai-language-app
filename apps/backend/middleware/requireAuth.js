// middleware/requireAuth.js
const jwt = require('jsonwebtoken');

function requireAuth(req, res) {
  const header = req.headers['authorization'] || req.headers['Authorization'];
  const token = header?.split(' ')[1];

  if (!token) {
    res.status(403).json({ message: 'No token provided' });
    return null;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    return decoded; // { userId, email, iat, exp }
  } catch (err) {
    res.status(401).json({ message: 'Invalid token' });
    return null;
  }
}

function optionalAuth(req) {
  const header = req.headers['authorization'] || req.headers['Authorization'];
  const token = header?.split(' ')[1];
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET_KEY);
  } catch {
    return null;
  }
}

module.exports = { requireAuth, optionalAuth };