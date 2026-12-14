// api/auth/google.js
//
// POST /api/auth/google — Verify a Google ID token (GIS credential), find or
// create the user with seamless account merging, and return an app JWT.
//
const connectDB = require("../_lib/database");
const jwt = require("jsonwebtoken");
const User = require("../../models/User");
const allowCors = require("../_utils/cors");
const { verifyIdToken, findOrCreateGoogleUser } = require("../../services/auth/googleAuth");
const { validateGoogleEmail } = require("../../services/auth/emailPolicy");
const { sendAuthError } = require("./_errors");

const handler = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { credential } = req.body || {};

  if (!credential || typeof credential !== 'string') {
    return res.status(400).json({
      error: 'GOOGLE_CREDENTIAL_REQUIRED',
      code: 'GOOGLE_CREDENTIAL_REQUIRED',
      message: 'Google Sign-In credential is required.',
    });
  }

  try {
    await connectDB();

    // 1. Cryptographically verify the Google ID token.
    const profile = await verifyIdToken(credential);

    // 2. Defense-in-depth: reject disposable domains even on Google sign-up.
    validateGoogleEmail(profile.email);

    // 3. Find or create the user (with seamless account merging).
    const { user, isNew, merged, adminNotificationSent } = await findOrCreateGoogleUser({
      profile,
      UserModel: User,
    });

    // 4. Mint and return the standard app JWT.
    const token = jwt.sign(
      { userId: user._id, email: user.email, emailVerified: true },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      message: isNew
        ? "Account created with Google. You're signed in."
        : merged
          ? "Google account linked to your existing account. You're signed in."
          : "Signed in with Google.",
      token,
      user: {
        id: user._id,
        email: user.email,
        isEmailVerified: true,
        authProvider: user.authProvider,
        username: user.username || undefined,
      },
      isNew,
      merged,
      adminNotificationSent,
    });
  } catch (err) {
    return sendAuthError(res, err, "Google Sign-In failed. Please try again.");
  }
};

module.exports = allowCors(handler);
