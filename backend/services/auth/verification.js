// services/auth/verification.js
//
// Email-verification token primitives. Tokens are generated with a CSPRNG,
// only their SHA-256 hash is persisted, and they expire after a configurable
// window. Nothing in this module touches the database or the network, which
// keeps it trivially unit-testable.
const crypto = require('crypto');

const TOKEN_BYTES = 32;
const DEFAULT_TTL_HOURS = 24;
const DEFAULT_APP_VERIFY_URL =
  'https://duobingo-is-a-duolingo-inspired-web-application.vercel.app/#/verify-email';

function generateVerificationToken() {
  return crypto.randomBytes(TOKEN_BYTES).toString('hex');
}

function hashVerificationToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function isValidVerificationToken(token) {
  return typeof token === 'string' && /^[a-f0-9]{64}$/i.test(token);
}

function getVerificationTtlHours(ttlHours = process.env.EMAIL_VERIFICATION_TTL_HOURS) {
  const parsed = Number(ttlHours);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TTL_HOURS;
}

function getVerificationExpiry(now = new Date(), ttlHours = process.env.EMAIL_VERIFICATION_TTL_HOURS) {
  return new Date(now.getTime() + getVerificationTtlHours(ttlHours) * 60 * 60 * 1000);
}

/**
 * Build the link that is emailed to the user. The default target is the hash
 * route used by the Vue router (`/#/verify-email`), so no server rewrite is
 * required. A `{token}` placeholder is also supported when APP_VERIFY_URL is
 * configured explicitly.
 */
function buildVerificationUrl(token, baseUrl = process.env.APP_VERIFY_URL) {
  const base = (baseUrl && String(baseUrl).trim()) || DEFAULT_APP_VERIFY_URL;

  if (base.includes('{token}')) {
    return base.replace('{token}', encodeURIComponent(token));
  }

  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}token=${encodeURIComponent(token)}`;
}

module.exports = {
  DEFAULT_APP_VERIFY_URL,
  DEFAULT_TTL_HOURS,
  TOKEN_BYTES,
  buildVerificationUrl,
  generateVerificationToken,
  getVerificationExpiry,
  getVerificationTtlHours,
  hashVerificationToken,
  isValidVerificationToken,
};
