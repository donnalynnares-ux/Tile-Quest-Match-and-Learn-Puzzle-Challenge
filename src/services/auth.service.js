const env = require('../config/env');
const password = require('../security/password');
const token = require('../security/token');
const userRepository = require('../repositories/user.repository');
const { unauthorized } = require('../errors/app-error');

async function register(data) {
  const passwordHash = await password.hash(data.password);
  return userRepository.create({
    school_id: data.school_id,
    full_name: data.full_name,
    email: data.email,
    role: 'PLAYER',
    password_hash: passwordHash,
  });
}

async function login({ school_id, password: plainPassword }) {
  const account = await userRepository.findForLogin(school_id);
  const matches = await password.matches(plainPassword, account && account.password_hash);
  if (!matches) {
    throw unauthorized('The school ID or password is incorrect.', 'INVALID_CREDENTIALS');
  }

  return {
    token: token.issue(account),
    token_type: 'Bearer',
    expires_in: env.jwt.expiresIn,
    account,
  };
}

module.exports = { register, login };
