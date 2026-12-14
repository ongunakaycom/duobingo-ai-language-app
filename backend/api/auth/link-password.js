// api/auth/link-password.js
//
// POST /api/auth/link-password — Allow an authenticated Google-only corporate
// user to optionally set a password, upgrading the account to 'hybrid'.
// Protected by requireAuth.
//
const connectDB = require("../_lib/database");
const jwt = require("jsonwebtoken");
const User = require("../../models/User");
const allowCors = require("../_utils/cors");
const { requireAuth } = require("../../middleware/requireAuth");
const { sendAuthError } = require("./_errors");

const handler = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const authResult = await requireAuth(req, res);
  if (!authResult) return; // requireAuth already sent the error response

  const { password } = req.body || {};

  if (!password || typeof password !== 'string' || !password.trim()) {
    return res.status(400).json({
      error: 'INVALID_INPUT',
      code: 'INVALID_INPUT',
      message: 'A password is required.',
    });
  }

  try {
    await connectDB();

    const user = await User.findById(authResult.userId);
    if (!user) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    if (user.password) {
      return res.status(409).json({
        error: 'PASSWORD_ALREADY_SET',
        code: 'PASSWORD_ALREADY_SET',
        message: 'This account already has a password.',
      });
    }

    user.password = password.trim();
    if (user.authProvider === 'google') {
      user.authProvider = 'hybrid';
    }
    await user.save();

    const token = jwt.sign(
      { userId: user._id, email: user.email, emailVerified: true },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      message: "Password set. You can now sign in with email/password or Google.",
      token,
      user: {
        id: user._id,
        email: user.email,
        isEmailVerified: true,
        authProvider: user.authProvider,
      },
    });
  } catch (err) {
    return sendAuthError(res, err, "Could not set password. Please try again.");
  }
};

module.exports = allowCors(handler);
