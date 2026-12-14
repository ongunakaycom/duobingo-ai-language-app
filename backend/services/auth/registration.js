// services/auth/registration.js
//
// Manual (password-based) signup with corporate-email policy. Creates an
// unverified account, sends a verification email, and notifies the admin.
//
// Policy (signup only — login is backward compatible):
//   - Disposable domain → DISPOSABLE_EMAIL_NOT_ALLOWED (400)
//   - @gmail.com / @googlemail.com → USE_GOOGLE_SIGNIN (400)
//   - Other free webmail → CORPORATE_EMAIL_REQUIRED (400)
//   - Corporate / institutional → allowed, goes through verification flow
//
const AuthError = require('./AuthError');
const normalizeEmail = require('./normalizeEmail');
const { validateManualSignupEmail } = require('./emailPolicy');
const {
  buildVerificationUrl,
  generateVerificationToken,
  getVerificationExpiry,
  hashVerificationToken,
} = require('./verification');
const { sendVerificationEmail, sendNewUserAdminNotification } = require('../email/mailer');

/**
 * Creates an unverified corporate account, persists only the token hash,
 * sends the verification email, and notifies the admin. No session token is
 * ever returned from this service.
 */
async function registerUser({
  email,
  password,
  UserModel,
  sendEmail = sendVerificationEmail,
  sendAdminNotification = sendNewUserAdminNotification,
  now = new Date(),
  ttlHours,
  appName = 'Duobingo',
}) {
  const normalizedEmail = normalizeEmail(email);

  // --- Corporate-email policy enforcement (signup only) ---
  const { domain } = validateManualSignupEmail(normalizedEmail);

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
    authProvider: 'local',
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

  // Best-effort admin notification — never blocks user signup.
  try {
    await sendAdminNotification({
      email: normalizedEmail,
      username: user.username || undefined,
      provider: 'Corporate Email',
      isVerified: false,
      createdAt: user.createdAt || now,
    });
  } catch (error) {
    console.error('[auth] admin notification failed:', error.message);
  }

  return { user, emailSent: true, domain };
}

module.exports = { registerUser };
