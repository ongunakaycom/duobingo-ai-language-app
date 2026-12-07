// services/auth/registration.js
const AuthError = require('./AuthError');
const normalizeEmail = require('./normalizeEmail');
const {
  buildVerificationUrl,
  generateVerificationToken,
  getVerificationExpiry,
  hashVerificationToken,
} = require('./verification');
const { sendVerificationEmail } = require('../email/mailer');

/**
 * Creates an unverified account, persists only the token hash, and sends the
 * verification email. No session token is ever returned from this service.
 */
async function registerUser({
  email,
  password,
  UserModel,
  sendEmail = sendVerificationEmail,
  now = new Date(),
  ttlHours,
  appName = 'Duobingo',
}) {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || typeof password !== 'string' || !password.trim()) {
    throw new AuthError('INVALID_INPUT', 'Email and password are required.', 400);
  }

  const existingUser = await UserModel.findOne({ email: normalizedEmail });
  if (existingUser) {
    if (existingUser.isEmailVerified === true) {
      throw new AuthError(
        'USER_ALREADY_EXISTS',
        'An account with this email already exists.',
        409
      );
    }

    throw new AuthError(
      'EMAIL_NOT_VERIFIED',
      'This account exists but its email is not verified. Request a new verification email.',
      409,
      { email: normalizedEmail, requiresEmailVerification: true }
    );
  }

  const token = generateVerificationToken();
  const tokenHash = hashVerificationToken(token);
  const expiresAt = getVerificationExpiry(now, ttlHours);

  const user = await UserModel.create({
    email: normalizedEmail,
    password,
    isEmailVerified: false,
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpires: expiresAt,
    emailVerificationLastSentAt: now,
  });

  const verifyUrl = buildVerificationUrl(token);

  try {
    await sendEmail({ to: normalizedEmail, token, verifyUrl, expiresAt, appName });
  } catch (error) {
    console.error('[auth] verification email failed:', error.message);
    throw new AuthError(
      'VERIFICATION_EMAIL_FAILED',
      'Account created, but the verification email could not be sent. Try resending it shortly.',
      502,
      { email: normalizedEmail, requiresEmailVerification: true }
    );
  }

  return { user, emailSent: true };
}

module.exports = { registerUser };
