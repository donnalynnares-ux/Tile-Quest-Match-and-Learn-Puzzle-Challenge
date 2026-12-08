'use strict';

function toJson(user) {
  if (!user) return null;

  const plain = typeof user.get === 'function' ? user.get({ plain: true }) : user;
  return {
    user_id: plain.user_id,
    school_id: plain.school_id,
    full_name: plain.full_name,
    email: plain.email,
    role: plain.role,
    created_at: plain.created_at,
  };
}

module.exports = { toJson };
