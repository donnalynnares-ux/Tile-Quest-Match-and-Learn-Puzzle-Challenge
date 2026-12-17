// Loads .env once and fails fast when a required key is missing.
require('dotenv').config({ quiet: true });

const REQUIRED = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'HUB_API_KEY', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'CORS_ORIGINS'];
const missing = REQUIRED.filter((key) => !process.env[key]);
const corsOrigins = (process.env.CORS_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean);

if (missing.length > 0 || corsOrigins.length === 0) {
  throw new Error(
    `${missing.length > 0 ? `Missing required .env keys: ${missing.join(', ')}. ` : 'CORS_ORIGINS must contain at least one origin. '}` +
      'Copy .env.example to .env and fill in your own values.'
  );
}

if (process.env.JWT_SECRET.length < 64 && process.env.GITHUB_ACTIONS !== 'true') {
  throw new Error('JWT_SECRET must be at least 64 characters long.');
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3001,
  hubApiKey: process.env.HUB_API_KEY,
  bcryptRounds: 10,
  corsOrigins,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN,
  },
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    name: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
};
