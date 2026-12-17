const userRepository = require('../repositories/user.repository');
const { conflict, notFound } = require('../errors/app-error');

function list() {
  return userRepository.findAll();
}

async function changeRole(userId, role, actor) {
  const account = await userRepository.findById(userId);
  if (!account) throw notFound('USER_NOT_FOUND', `No user has the id ${userId}.`);
  if (account.user_id === actor.user_id) {
    throw conflict('SELF_ROLE_CHANGE', 'You cannot change your own role.');
  }
  return userRepository.update(account, { role });
}

module.exports = { list, changeRole };
