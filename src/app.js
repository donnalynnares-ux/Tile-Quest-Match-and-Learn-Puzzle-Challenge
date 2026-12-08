// Builds the Express app. Does NOT start listening - server.js does that.
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const env = require('./config/env');
const routes = require('./routes');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const app = express();

// Middleware runs in this order for every request.
if (env.app.env !== 'test') app.use(morgan('dev'));
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.cors.origins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
}));
app.use(express.json());

// Hub Contract: every endpoint lives under /api/v1
app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
