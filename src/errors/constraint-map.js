// A database rule was broken -> what the client should hear.
// The key is the constraint name from YOUR migration. PostgreSQL names a
// foreign key "<table>_<column>_fkey" when the migration does not name it.
// Write one entry for each constraint a client can hit. Example:
//
//   uq_player_nickname: {
//     status: 409,
//     code: 'NICKNAME_TAKEN',
//     message: 'That nickname is already used in this game.',
//   },
//
// A constraint that is not listed here still answers 409, with the code CONFLICT.
module.exports = {
  users_school_id_key: {
    status: 409,
    code: 'DUPLICATE_SCHOOL_ID',
    message: 'That school ID is already registered.',
  },
  users_email_key: {
    status: 409,
    code: 'DUPLICATE_EMAIL',
    message: 'That email address is already registered.',
  },
  game_sessions_join_pin_key: {
    status: 409,
    code: 'JOIN_CODE_TAKEN',
    message: 'That game joining code is already in use. Try again.',
  },
  uq_one_seat: {
    status: 409,
    code: 'ALREADY_JOINED',
    message: 'This player already has a seat in that game.',
  },
  players_session_id_fkey: {
    status: 409,
    code: 'INVALID_SESSION',
    message: 'The requested game session is no longer available.',
  },
  players_user_id_fkey: {
    status: 409,
    code: 'INVALID_PLAYER',
    message: 'The player account is no longer available.',
  },
};
