const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

// The token carries only the user id and a tokenVersion. Role and status are always read
// from the database, so demotions and deactivations take effect immediately.
function signAccessToken(user) {
  return jwt.sign({ sub: user.id, tv: user.tokenVersion }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
}

const randomToken = () => crypto.randomBytes(32).toString('hex');
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

module.exports = { signAccessToken, verifyAccessToken, randomToken, sha256 };
