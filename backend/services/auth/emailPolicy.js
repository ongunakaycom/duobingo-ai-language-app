// services/auth/emailPolicy.js
//
// Corporate-only email policy for manual (password-based) signup.
//
// Manual LOGIN continues to accept existing legacy accounts (backward
// compatible). Manual SIGNUP enforces:
//   1. No temporary / disposable email domains.
//   2. No free consumer webmail domains (gmail, yahoo, outlook, etc.) — users
//      on those domains must use "Continue with Google".
//   3. Corporate / institutional domains proceed through the normal email
//      verification flow.
//
// Google OAuth sign-ups are NOT subject to the corporate-domain rule — any
// Google-verified email (including @gmail.com) is accepted, with
// disposable-domain checking applied as defense-in-depth.

const DISPOSABLE_DOMAINS = new Set([
  // Widely used temporary / disposable mail providers
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  '10minutemail.net',
  '10minutemail.org',
  'guerrillamail.com',
  'guerrillamail.net',
  'guerrillamail.org',
  'guerrillamail.biz',
  'guerrillamail.de',
  'yopmail.com',
  'yopmail.net',
  'yopmail.org',
  'yopmail.fr',
  'trashmail.com',
  'trashmail.net',
  'trashmail.org',
  'sharklasers.com',
  'grr.la',
  'spamgourmet.com',
  'spamgourmet.net',
  'spamgourmet.org',
  'maildrop.cc',
  'maildrop.cf',
  'maildrop.gq',
  'maildrop.ml',
  'maildrop.tk',
  'getnada.com',
  'getnada.eu',
  'getnada.org',
  'temp-mail.org',
  'temp-mail.net',
  'temp-mail.com',
  'mohmal.com',
  'mohmal.in',
  'mohmal.im',
  'mohmal.tech',
  'dispostable.com',
  'dispostable.net',
  'dispostable.org',
  'fakeinbox.com',
  'fakeinbox.net',
  'fakeinbox.org',
  'throwawaymail.com',
  'throwawaymail.net',
  'throwawaymail.org',
  'tempmailo.com',
  'tempmailo.net',
  'tempmailo.org',
  'tempmailaddress.com',
  'tempmailaddress.net',
  'tempmailaddress.org',
  'tempmailbox.com',
  'tempmailbox.net',
  'tempmailbox.org',
  'tempmailo.co',
  'tempmailo.me',
  'tempmailo.us',
  'temp-mail.io',
  'temp-mail.biz',
  'temp-mail.info',
  'temp-mail.me',
  'temp-mail.pro',
  'temp-mail.site',
  'temp-mail.tech',
  'tempmail.world',
  'tempmail.email',
  'tempmail.fyi',
  'tempmail.plus',
  'tempmail.red',
  'tempmail.top',
  'tempmail.vin',
  'tempmail.vip',
  'tempmail.zone',
  'tempmailo.co',
  'tempmailo.io',
  'tempmailo.me',
  'tempmailo.pro',
  'tempmailo.site',
  'tempmailo.tech',
  'tempmailo.top',
  'tempmailo.vin',
  'tempmailo.vip',
  'tempmailo.zone',
]);

const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'yahoo.ca',
  'yahoo.com.au',
  'yahoo.de',
  'yahoo.fr',
  'yahoo.in',
  'yahoo.it',
  'yahoo.co.jp',
  'ymail.com',
  'rocketmail.com',
  'rocketmail.com',
  'hotmail.com',
  'hotmail.co.uk',
  'hotmail.fr',
  'hotmail.it',
  'hotmail.es',
  'hotmail.de',
  'outlook.com',
  'outlook.co.uk',
  'outlook.fr',
  'outlook.it',
  'outlook.es',
  'outlook.de',
  'outlook.jp',
  'live.com',
  'live.co.uk',
  'live.fr',
  'live.it',
  'live.de',
  'live.ca',
  'live.com.au',
  'msn.com',
  'msn.co.uk',
  'msn.fr',
  'msn.it',
  'msn.de',
  'icloud.com',
  'icloud.co.uk',
  'icloud.fr',
  'icloud.com.au',
  'me.com',
  'mac.com',
  'aol.com',
  'aol.co.uk',
  'aol.fr',
  'proton.me',
  'protonmail.com',
  'protonmail.ch',
  'proton.me',
  'zoho.com',
  'zoho.co.uk',
  'zoho.fr',
  'zoho.in',
  'zoho.com.au',
  'gmx.com',
  'gmx.co.uk',
  'gmx.de',
  'gmx.fr',
  'gmx.net',
  'gmx.ch',
  'gmx.at',
  'gmx.us',
  'mail.com',
  'email.com',
  'usa.com',
  'usa.net',
  'fastmail.com',
  'fastmail.co.uk',
  'fastmail.fr',
  'fastmail.de',
  'fastmail.net',
  'fastmail.es',
  'fastmail.jp',
  'fastmail.se',
  'hushmail.com',
  'hushmail.com',
  'inbox.com',
  'lavabit.com',
  'riseup.net',
  'tutanota.com',
  'tutanota.de',
  'tutanota.com',
  'tutanota.eu',
  'tutanota.fr',
  'tutanota.it',
  'tutanota.jp',
  'tutanota.pl',
  'tutanota.es',
]);

function getDomain(email) {
  const at = String(email || '').lastIndexOf('@');
  if (at === -1 || at === 0 || at === String(email).length - 1) return '';
  return String(email).slice(at + 1).toLowerCase();
}

function isDisposableDomain(domain) {
  return DISPOSABLE_DOMAINS.has(domain);
}

function isFreeWebmailDomain(domain) {
  return FREE_WEBMAIL_DOMAINS.has(domain);
}

function isCorporateDomain(domain) {
  return !isDisposableDomain(domain) && !isFreeWebmailDomain(domain);
}

/**
 * Validate an email for manual (password-based) SIGNUP.
 *
 * Returns { ok: true } when the email is allowed, or throws an AuthError
 * with the appropriate code and HTTP 400 status when it is not.
 *
 * Rules (signup only — login is unaffected):
 *   - Disposable domain → DISPOSABLE_EMAIL_NOT_ALLOWED
 *   - @gmail.com / @googlemail.com → USE_GOOGLE_SIGNIN
 *   - Other free webmail → CORPORATE_EMAIL_REQUIRED
 *   - Corporate / institutional → allowed
 */
function validateManualSignupEmail(email) {
  const AuthError = require('./AuthError');
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const domain = getDomain(normalizedEmail);

  if (!domain) {
    throw new AuthError(
      'INVALID_INPUT',
      'A valid email address is required.',
      400
    );
  }

  if (isDisposableDomain(domain)) {
    throw new AuthError(
      'DISPOSABLE_EMAIL_NOT_ALLOWED',
      'Temporary or disposable email addresses are not allowed.',
      400
    );
  }

  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    throw new AuthError(
      'USE_GOOGLE_SIGNIN',
      "Gmail accounts don't need a password form — please click 'Continue with Google' to sign in instantly.",
      400
    );
  }

  if (isFreeWebmailDomain(domain)) {
    throw new AuthError(
      'CORPORATE_EMAIL_REQUIRED',
      'Email/password registration is reserved for corporate or institutional domains. Personal users can sign in instantly with Google.',
      400
    );
  }

  return { ok: true, email: normalizedEmail, domain };
}

/**
 * Defense-in-depth check for Google OAuth sign-ups: reject disposable domains
 * even though Google itself has verified the email.
 */
function validateGoogleEmail(email) {
  const AuthError = require('./AuthError');
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const domain = getDomain(normalizedEmail);

  if (!domain) {
    throw new AuthError(
      'INVALID_INPUT',
      'Google account has no valid email address.',
      400
    );
  }

  if (isDisposableDomain(domain)) {
    throw new AuthError(
      'DISPOSABLE_EMAIL_NOT_ALLOWED',
      'Temporary or disposable email addresses are not allowed.',
      400
    );
  }

  return { ok: true, email: normalizedEmail, domain };
}

module.exports = {
  validateManualSignupEmail,
  validateGoogleEmail,
  isDisposableDomain,
  isFreeWebmailDomain,
  isCorporateDomain,
  DISPOSABLE_DOMAINS,
  FREE_WEBMAIL_DOMAINS,
};
