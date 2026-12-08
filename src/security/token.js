// Login tokens: JSON Web Tokens signed with HS256 and JWT_SECRET.
// The payload says WHO (sub) and WHAT ROLE. It is signed, not encrypted:
// anyone can read it, nobody can change it without the secret.
const jwt = require('jsonwebtoken');
const env = require('../config/env');

function issue(user) {
  return jwt.sign(
    { sub: String(user.user_id), role: user.role },
    env.auth.jwtSecret,
    { algorithm: 'HS256', expiresIn: env.auth.jwtExpiresIn }
  );
}

// Returns the payload, or throws when the token is forged, damaged or expired.
function verify(token) {
  return jwt.verify(token, env.auth.jwtSecret, { algorithms: ['HS256'] });
}

function expiresInSeconds(token) {
  const payload = jwt.decode(token);
  if (!payload || !Number.isInteger(payload.exp) || !Number.isInteger(payload.iat)) {
    throw new Error('The issued token does not contain expiry timestamps.');
  }
  return payload.exp - payload.iat;
}

module.exports = { issue, verify, expiresInSeconds };
