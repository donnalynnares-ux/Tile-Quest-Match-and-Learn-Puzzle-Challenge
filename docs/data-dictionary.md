# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-17, then described by hand.

### `Admins`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `admin_id` | integer | no | auto number | PK | Unique row ID for a legacy administrator account. |
| `username` | character varying(255) | no |  |  | Username used by the original puzzle-demo administrator login. |
| `password_hash` | character varying(255) | no |  |  | Hashed password for the legacy administrator account; never return it to a client. |
| `role` | character varying(255) | no |  |  | Role label used by the original puzzle demo. |
| `createdAt` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this legacy administrator record was created. |
| `updatedAt` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this legacy administrator record was last updated. |

### `Game_Progresses`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `progress_id` | integer | no | auto number | PK | Unique row ID for a player's legacy game progress. |
| `player_id` | integer | no |  | FK REFERENCES "Players"(player_id) ON UPDATE CASCADE ON DELETE CASCADE | Legacy player who earned this progress record. |
| `level_id` | integer | no |  | FK REFERENCES "Levels"(level_id) ON UPDATE CASCADE ON DELETE CASCADE | Legacy level this progress record belongs to. |
| `score` | integer | no | `0` |  | Score earned by the player for this level. |
| `createdAt` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this legacy progress record was created. |
| `updatedAt` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this legacy progress record was last updated. |

### `Levels`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `level_id` | integer | no | auto number | PK | Unique row ID for a level in the original puzzle demo. |
| `level_number` | integer | no |  |  | The level's number in the legacy game. |
| `difficulty` | character varying(255) | no |  |  | Difficulty label assigned to the legacy level. |
| `createdAt` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this legacy level was created. |
| `updatedAt` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this legacy level was last updated. |

### `Players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_id` | integer | no | auto number | PK | Unique row ID for a player in the original puzzle demo. |
| `player_name` | character varying(100) | no |  |  | Display name of the legacy puzzle-demo player. |
| `total_score` | integer | no | `0` |  | Player's cumulative score in the legacy puzzle demo. |
| `createdAt` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this legacy player record was created. |
| `updatedAt` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this legacy player record was last updated. |

### `Puzzles`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `puzzle_id` | integer | no | auto number | PK | Unique row ID for a legacy puzzle. |
| `level_id` | integer | no |  | FK REFERENCES "Levels"(level_id) ON UPDATE CASCADE ON DELETE CASCADE | Legacy level containing this puzzle. |
| `required_pairs` | integer | no |  |  | Number of matching tile pairs required to complete the puzzle. |
| `createdAt` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this legacy puzzle was created. |
| `updatedAt` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this legacy puzzle was last updated. |

### `Questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | PK | Unique row ID for a question in the legacy level-based game. |
| `level_id` | integer | no |  | FK REFERENCES "Levels"(level_id) ON UPDATE CASCADE ON DELETE CASCADE | Legacy level whose quiz contains this question. |
| `question_text` | text | no |  |  | Question shown in the legacy level-based quiz. |
| `answer` | character varying(255) | no |  |  | Correct text answer used by the legacy quiz. |
| `createdAt` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this legacy question was created. |
| `updatedAt` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this legacy question was last updated. |

### `answers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | integer | no | auto number | PK | Unique row ID for one submitted answer. |
| `player_id` | integer | no |  | FK REFERENCES players(player_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_player_question_answer) | Player seat that submitted the answer; unique with `question_id` so this player can answer each question once. |
| `question_id` | integer | no |  | FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_player_question_answer) | Question being answered; unique with `player_id` to prevent duplicate attempts. |
| `answer_text` | character varying(255) | no |  |  | Text of the selected choice submitted by the player. |
| `is_correct` | boolean | no | `false` |  | Whether the selected choice was correct and submitted within the allowed time. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Server time when the answer was recorded. |

### `choices`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `choice_id` | integer | no | auto number | PK | Unique row ID for one multiple-choice option. |
| `question_id` | integer | no |  | FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE CASCADE | Question this option belongs to. |
| `choice_text` | character varying(255) | no |  |  | Text displayed to the player as an answer option. |
| `is_correct` | boolean | no | `false` |  | Whether this is the correct option; the service requires exactly one correct option per question. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this answer option was created. |

### `game_sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | PK | Unique row ID for a hosted game session. |
| `set_id` | integer | no |  | FK REFERENCES question_sets(set_id) ON UPDATE CASCADE ON DELETE RESTRICT | Question set used for this session; the set cannot be deleted while a session refers to it. |
| `host_id` | integer | no |  | FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT | Account hosting the session; that account cannot be deleted while the session exists. |
| `join_pin` | character varying(6) | no |  | UNIQUE (game_sessions_join_pin_key) | Six-digit code players use to find and join the session. |
| `status` | character varying(20) | no | `'LOBBY'` |  | Current state, such as lobby, running, or closed. |
| `started_at` | timestamp with time zone | yes |  |  | Time when the host started the session. |
| `ended_at` | timestamp with time zone | yes |  |  | Time when the session was closed. |
| `max_players` | integer | no | `50` |  | Maximum number of player seats allowed in the session. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this session was created. |
| `current_position` | integer | no | `0` |  | Position of the active question in the session's question set; zero means not started. |
| `question_started_at` | timestamp with time zone | yes |  |  | Server time when the current question timer began. |

### `players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_id` | integer | no | auto number | PK | Unique row ID for a player seat in a session. |
| `session_id` | integer | no |  | FK REFERENCES game_sessions(session_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_one_seat) | Session this player joined; unique with `user_id` so an account has one seat per session. |
| `user_id` | integer | no |  | FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_one_seat) | Account in this seat; unique with `session_id` to prevent duplicate seats. |
| `nickname` | character varying(60) | no |  |  | Name shown for this player in the game and leaderboard. |
| `score` | integer | no | `0` |  | Total points the server awarded to this player in the session. |
| `last_seen_at` | timestamp with time zone | yes |  |  | Most recent time the backend recorded activity for this seat. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when the player joined the session. |

### `question_sets`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `set_id` | integer | no | auto number | PK | Unique row ID for a question set. |
| `host_id` | integer | no |  | FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE | Account that owns and manages this question set. |
| `title` | character varying(150) | no |  |  | Name displayed for the question set. |
| `subject` | character varying(60) | yes |  |  | Optional school subject or topic for the set. |
| `is_public` | boolean | no | `false` |  | Whether the set is marked public; new sets are private by default. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this question set was created. |
| `cover_url` | character varying(255) | yes |  |  | Optional URL/path of the uploaded cover image. |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | PK | Unique row ID for a question in a question set. |
| `set_id` | integer | no |  | FK REFERENCES question_sets(set_id) ON UPDATE CASCADE ON DELETE CASCADE | Question set this question belongs to. |
| `question_text` | text | no |  |  | Question text shown to players during a session. |
| `answer` | character varying(255) | no |  |  | Correct choice text, kept in the earlier text-answer column for compatibility; gameplay validates from `choices`. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this question was created. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | PK | Unique row ID for an account. |
| `school_id` | character varying(20) | no |  | UNIQUE (users_school_id_key) | Account's school identifier; it must be unique. |
| `full_name` | character varying(100) | no |  |  | Account holder's name. |
| `email` | character varying(255) | no |  | UNIQUE (users_email_key) | Account email address; it must be unique. |
| `role` | character varying(20) | no | `'PLAYER'` |  | Access role, such as PLAYER, HOST, or ADMIN. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time when this account was created. |
| `password_hash` | character varying(60) | yes |  |  | Bcrypt password hash; nullable for legacy records and never returned to clients. |

