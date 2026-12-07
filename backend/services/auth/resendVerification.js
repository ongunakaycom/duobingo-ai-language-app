// services/auth/resendVerification.js
const AuthError = require('./AuthError');
const normalizeEmail = require('./normalizeEmail');
const {
  buildVerificationUrl,
  generateVerificationToken,
  getVerificationExpiry,
  hashVerificationToken,
} = require('./verification');
const { sendVerificationEmail } = require('../email/mailer');

const DEFAULT_COOLDOWN_SECONDS = 60;

function getCooldownMs(cooldownMs) {
  if (Number.isFinite(Number(cooldownMs)) && Number(cooldownMs) > 0) {
    return Number(cooldownMs);
  }
  const seconds = Number(process.env.EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS);
  return (Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_COOLDOWN_SECONDS) * 1000;
}

/**
 * Issues a fresh token for an unverified account, subject to a cooldown.
 * Unknown addresses and verified accounts return non-enumerating statuses.
 */
async function resendVerificationEmail({
  email,
  UserModel,
  sendEmail = sendVerificationEmail,
  now = new Date(),
  cooldownMs,
  ttlHours,
  appName = 'Duobingo',
}) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    throw new AuthError('INVALID_INPUT', 'Email is required.', 400);
  }

  const user = await UserModel.findOne({ email: normalizedEmail });
  if (!user) {
    return { status: 'unknown' };
  }

  if (user.isEmailVerified === true) {
    return { status: 'already_verified', user };
  }

  const effectiveCooldown = getCooldownMs(cooldownMs);
  const lastSentAt = user.emailVerificationLastSentAt
    ? new Date(user.emailVerificationLastSentAt)
    : null;

  if (lastSentAt && !Number.isNaN(lastSentAt.getTime())) {
    const elapsed = now.getTime() - lastSentAt.getTime();
    if (elapsed < effectiveCooldown) {
      const retryAfterSeconds = Math.max(1, Math.ceil((effectiveCooldown - elapsed) / 1000));
      throw new AuthError(
        'RESEND_RATE_LIMITED',
        'Please wait before requesting another verification email.',
        429,
        { retryAfterSeconds }
      );
    }
  }

  const token = generateVerificationToken();
  user.emailVerificationTokenHash = hashVerificationToken(token);
  user.emailVerificationExpires = getVerificationExpiry(now, ttlHours);
  user.emailVerificationLastSentAt = now;
  await user.save();

  const verifyUrl = buildVerificationUrl(token);

  try {
    await sendEmail({
      to: normalizedEmail,
      token,
      verifyUrl,
      expiresAt: user.emailVerificationExpires,
      appName,
    });
  } catch (error) {
    console.error('[auth] resend verification email failed:', error.message);
    throw new AuthError(
      'VERIFICATION_EMAIL_FAILED',
      'The verification email could not be sent. Try again shortly.',
      502,
      { email: normalizedEmail, requiresEmailVerification: true }
    );
  }

  return { status: 'sent', user };
}

module.exports = { DEFAULT_COOLDOWN_SECONDS, getCooldownMs, resendVerificationEmail };
