const crypto = require('crypto');

module.exports = (req, res) => {
  const secret = crypto.randomBytes(64).toString('hex');
  res.status(200).json({ secret });
};
