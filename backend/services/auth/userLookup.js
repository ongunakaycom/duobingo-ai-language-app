// services/auth/userLookup.js
//
// Single place where authentication middleware loads the authoritative user
// record. Keeping this in a service makes the middleware easy to test by
// stubbing `User.findById`.
const User = require('../../models/User');

async function findUserById(userId) {
  if (!userId) return null;
  return User.findById(userId)
    .select('_id email isEmailVerified')
    .lean();
}

function isVerifiedUser(user) {
  return Boolean(user) && user.isEmailVerified === true;
}

module.exports = { findUserById, isVerifiedUser };
