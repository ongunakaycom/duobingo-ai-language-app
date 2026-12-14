// services/auth/login.js
const AuthError = require('./AuthError');
const normalizeEmail = require('./normalizeEmail');
const { isLegacyAccount } = require('./legacyAccount');

async function authenticateUser({ email, password, UserModel }) {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !password?.trim()) {
    throw new AuthError('INVALID_INPUT', 'Email and password are required.', 400);
  }

  const user = await UserModel.findOne({ email: normalizedEmail });
  if (!user) {
    throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password.', 400);
  }

  // Guard: Google-only accounts (password: null) cannot log in via password form.
  if (!user.password) {
    throw new AuthError(
      'USE_GOOGLE_SIGNIN',
      "This account uses Google Sign-In. Please click 'Continue with Google'.",
      400
    );
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password.', 400);
  }

  if (isLegacyAccount(user)) {
    user.isEmailVerified = true;
    user.emailVerificationTokenHash = null;
    user.emailVerificationExpires = null;
    user.emailVerificationLastSentAt = null;
    await user.save();
  }

  if (user.isEmailVerified !== true) {
    throw new AuthError(
      'EMAIL_NOT_VERIFIED',
      'Please verify your email address before signing in.',
      403,
      { email: normalizedEmail, requiresEmailVerification: true }
    );
  }

  return user;
}

module.exports = { authenticateUser };
