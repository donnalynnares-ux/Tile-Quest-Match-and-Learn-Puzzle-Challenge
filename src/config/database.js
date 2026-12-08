'use strict';

require('dotenv').config();

const database = process.env.DB_NAME;
const port = Number(process.env.DB_PORT || 5432);

module.exports = {
  development: {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database,
    host: process.env.DB_HOST,
    port,
    dialect: 'postgres',
    logging: console.log,
  },
  test: {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: `${database}_test`,
    host: process.env.DB_HOST,
    port,
    dialect: 'postgres',
    logging: false,
  },
  production: {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database,
    host: process.env.DB_HOST,
    port,
    dialect: 'postgres',
    logging: false,
  },
};