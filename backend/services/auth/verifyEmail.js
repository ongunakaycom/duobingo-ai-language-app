// services/auth/verifyEmail.js
const AuthError = require('./AuthError');
const {
  hashVerificationToken,
  isValidVerificationToken,
} = require('./verification');

/**
 * Consumes a verification token. Valid tokens mark the account verified and
 * clear the token fields; invalid or expired tokens never flip the flag.
 */
async function verifyEmailToken({ token, UserModel, now = new Date() }) {
  if (!isValidVerificationToken(token)) {
    throw new AuthError(
      'INVALID_VERIFICATION_TOKEN',
      'This verification link is invalid or has expired.',
      400
    );
  }

  const tokenHash = hashVerificationToken(token);
  const user = await UserModel.findOne({ emailVerificationTokenHash: tokenHash });

  if (!user) {
    throw new AuthError(
      'INVALID_VERIFICATION_TOKEN',
      'This verification link is invalid or has expired.',
      400
    );
  }

  const expiresAt = user.emailVerificationExpires
    ? new Date(user.emailVerificationExpires)
    : null;

  if (!expiresAt || Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= now.getTime()) {
    user.emailVerificationTokenHash = null;
    user.emailVerificationExpires = null;
    if (typeof user.save === 'function') await user.save();

    throw new AuthError(
      'VERIFICATION_TOKEN_EXPIRED',
      'This verification link has expired. Request a new one.',
      400,
      { email: user.email, canResend: true }
    );
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpires = null;
  await user.save();

  return user;
}

module.exports = { verifyEmailToken };
