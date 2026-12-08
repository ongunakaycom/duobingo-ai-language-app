// Accounts created before this cutover are grandfathered into verified access.
// New signups after this UTC timestamp must confirm their email.
const LEGACY_USER_CUTOFF = new Date('2026-12-08T18:40:30.000Z');

function isLegacyAccount(user) {
  if (!user || user.isEmailVerified === true) return false;
  if (!user.createdAt) return true;

  const createdAt = new Date(user.createdAt).getTime();
  return Number.isFinite(createdAt) && createdAt < LEGACY_USER_CUTOFF.getTime();
}

module.exports = { LEGACY_USER_CUTOFF, isLegacyAccount };
