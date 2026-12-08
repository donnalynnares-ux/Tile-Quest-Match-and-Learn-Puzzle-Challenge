'use strict';

const password = require('../security/password');
const token = require('../security/token');
const userRepository = require('../repositories/user.repository');
const { unauthorized, notFound, conflict } = require('../errors/app-error');

async function register({ school_id, full_name, email, password: plain }) {
  const password_hash = await password.hash(plain);
  return userRepository.create({
    school_id,
    full_name,
    email,
    password_hash,
    role: 'PLAYER',
  });
}

async function login({ school_id, password: plain }) {
  const user = await userRepository.findForLogin(school_id);
  const ok = await password.matches(plain, user ? user.password_hash : null);
  if (!ok) {
    throw unauthorized('Invalid school ID or password', 'INVALID_CREDENTIALS');
  }

  const accessToken = token.issue(user);
  return {
    token: accessToken,
    token_type: 'Bearer',
    expires_in: token.expiresInSeconds(accessToken),
    user,
  };
}

function listUsers() {
  return userRepository.findAll();
}

async function updateUserRole(userId, role, actor) {
  if (String(userId) === String(actor.user_id)) {
    throw conflict('CANNOT_CHANGE_OWN_ROLE', 'Administrators cannot change their own role.');
  }

  const updated = await userRepository.updateRole(userId, role);
  if (!updated) throw notFound('USER_NOT_FOUND', 'No user was found with that ID.');
  return updated;
}

module.exports = { register, login, listUsers, updateUserRole };