// services/auth/userLookup.js
//
// Single place where authentication middleware loads the authoritative user
// record. Keeping this in a service makes the middleware easy to test by
// stubbing `User.findById`.
const User = require('../../models/User');
const { isLegacyAccount } = require('./legacyAccount');

async function findUserById(userId) {
  if (!userId) return null;
  return User.findById(userId)
    .select('_id email isEmailVerified createdAt')
    .lean();
}

function isVerifiedUser(user) {
  return Boolean(user) && (user.isEmailVerified === true || isLegacyAccount(user));
}

module.exports = { findUserById, isVerifiedUser };
