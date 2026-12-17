// Rebuild only the isolated <DB_NAME>_test database before each test run.
const { execFileSync } = require('child_process');
const { Client } = require('pg');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');

function quoteIdentifier(identifier) {
  return `"${identifier.replace(/"/g, '""')}"`;
}

module.exports = async () => {
  process.env.NODE_ENV = 'test';
  require('dotenv').config({ quiet: true });
  const env = require('../../src/config/env');

  if (env.db.url || !env.db.name.endsWith('_test') || env.db.name === process.env.DB_NAME) {
    throw new Error('Jest setup requires a local database named <DB_NAME>_test; refusing to rebuild another database.');
  }

  const admin = new Client({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: 'postgres',
  });
  await admin.connect();
  try {
    const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [env.db.name]);
    if (rowCount === 0) {
      await admin.query(`CREATE DATABASE ${quoteIdentifier(env.db.name)}`);
    }
  } finally {
    await admin.end();
  }

  const childEnv = { ...process.env, NODE_ENV: 'test' };
  const run = (command, args) => execFileSync(command, args, { cwd: ROOT, stdio: 'inherit', env: childEnv });
  run(process.execPath, ['scripts/db-wipe.js']);
  run('npx', ['sequelize-cli', 'db:migrate']);
  run('npx', ['sequelize-cli', 'db:seed:all']);
};
