// services/auth/googleAuth.js
//
// Google OAuth2 (GIS) ID-token verification, user lookup/creation, and
// seamless account merging for the "Continue with Google" flow.
//
// Merge semantics:
//   Case A — Existing email/password user clicks "Continue with Google"
//     (same normalized email): attach googleSub, flip authProvider to
//     'hybrid' (or 'google' if password was null), mark email verified,
//     clear pending verification tokens, return app JWT immediately.
//   Case B — Existing Google-only user (password: null) submits manual
//     corporate signup with same email + password: reject with 409 and
//     guide them to Google sign-in; an authenticated /api/auth/link-password
//     endpoint can later upgrade to 'hybrid'.
//   Case C — Brand-new Google user: create immediately with isEmailVerified:
//     true, no verification email, return JWT right away.

const { OAuth2Client } = require('google-auth-library');
const AuthError = require('./AuthError');
const normalizeEmail = require('./normalizeEmail');
const { sendNewUserAdminNotification } = require('../email/mailer');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const GOOGLE_ISSUERS = new Set([
  'accounts.google.com',
  'https://accounts.google.com',
]);

/**
 * Verify a Google ID token and return the decoded payload.
 * Throws AuthError on any verification failure.
 */
async function verifyIdToken(credential) {
  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
  } catch (error) {
    throw new AuthError(
      'GOOGLE_TOKEN_INVALID',
      'Google Sign-In token could not be verified. Please try again.',
      401
    );
  }

  const payload = ticket.getPayload();
  if (!payload) {
    throw new AuthError('GOOGLE_TOKEN_INVALID', 'Google token had no payload.', 401);
  }

  const issuer = payload.iss;
  if (!GOOGLE_ISSUERS.has(issuer)) {
    throw new AuthError('GOOGLE_TOKEN_INVALID', 'Untrusted Google token issuer.', 401);
  }

  const email = payload.email;
  if (!email || typeof email !== 'string') {
    throw new AuthError('GOOGLE_NO_EMAIL', 'Google account has no email address.', 401);
  }

  if (payload.email_verified !== true) {
    throw new AuthError(
      'GOOGLE_EMAIL_NOT_VERIFIED',
      'Google account email is not verified.',
      401
    );
  }

  const googleSub = payload.sub;
  if (!googleSub) {
    throw new AuthError('GOOGLE_NO_SUB', 'Google account has no subject identifier.', 401);
  }

  return {
    email: normalizeEmail(email),
    googleSub,
    name: payload.name || null,
    picture: payload.picture || null,
    emailVerified: Boolean(payload.email_verified),
    hostedDomain: payload.hd || null,
  };
}

/**
 * Find or create a user from a verified Google profile, merging accounts
 * when an existing local account shares the same email.
 *
 * Returns { user, isNew, merged, adminNotificationSent }.
 */
async function findOrCreateGoogleUser({ profile, UserModel, now = new Date() }) {
  const { email, googleSub, name, emailVerified } = profile;

  // Look up by Google subject first (exact Google account match).
  let user = await UserModel.findOne({ googleSub });

  if (user) {
    // Same Google account returning — ensure email verified + provider is at least 'google'.
    let changed = false;
    if (user.isEmailVerified !== true) {
      user.isEmailVerified = true;
      changed = true;
    }
    if (user.authProvider === 'local') {
      user.authProvider = 'google';
      changed = true;
    }
    // Clear any stale verification tokens.
    if (user.emailVerificationTokenHash) {
      user.emailVerificationTokenHash = null;
      user.emailVerificationExpires = null;
      user.emailVerificationLastSentAt = null;
      changed = true;
    }
    if (changed) await user.save();
    return { user, isNew: false, merged: false, adminNotificationSent: false };
  }

  // No Google-subject match — look up by email (account merge case).
  const existingByEmail = await UserModel.findOne({ email });

  if (existingByEmail) {
    // Case A: existing email/password (or hybrid) account — merge Google into it.
    const hadPassword = Boolean(existingByEmail.password);
    existingByEmail.googleSub = googleSub;
    existingByEmail.isEmailVerified = true;
    existingByEmail.emailVerificationTokenHash = null;
    existingByEmail.emailVerificationExpires = null;
    existingByEmail.emailVerificationLastSentAt = null;

    if (hadPassword) {
      existingByEmail.authProvider = 'hybrid'; // password + google both work
    } else {
      existingByEmail.authProvider = 'google'; // was Google-only, still Google-only
    }

    if (name && !existingByEmail.username) {
      existingByEmail.username = deriveUsername(name, email);
    }

    await existingByEmail.save();

    // No verification email, no admin notification for merges of existing users.
    return { user: existingByEmail, isNew: false, merged: true, adminNotificationSent: false };
  }

  // Case C: brand-new Google user — create immediately, verified, no email sent.
  const username = deriveUsername(name, email);

  user = await UserModel.create({
    email,
    password: null,
    googleSub,
    authProvider: 'google',
    isEmailVerified: true,
    username,
  });

  // Best-effort admin notification — never blocks authentication.
  let adminNotificationSent = false;
  try {
    await sendNewUserAdminNotification({
      email,
      username,
      provider: 'Google OAuth',
      isVerified: true,
      createdAt: user.createdAt || now,
    });
    adminNotificationSent = true;
  } catch (error) {
    console.error('[auth] admin notification failed:', error.message);
  }

  return { user, isNew: true, merged: false, adminNotificationSent };
}

/**
 * Derive a stable, unique-ish username from a Google profile name + email.
 */
function deriveUsername(name, email) {
  const base = (name || email.split('@')[0] || 'user')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 20) || 'user';
  const suffix = email.split('@')[0].slice(-4);
  return `${base}${suffix}`;
}

module.exports = {
  verifyIdToken,
  findOrCreateGoogleUser,
  client,
};
