// Builds the Express app. Does NOT start listening - server.js does that.
const express = require('express');
const morgan = require('morgan');
const env = require('./config/env');
const models = require('./models');
const routes = require('./routes');
const createAuthService = require('./services/auth.service');
const createAuthController = require('./controllers/auth.controller');
const createAuthRoutes = require('./routes/auth.routes');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const app = express();

if (env.nodeEnv !== 'test') app.use(morgan('dev'));
app.use(express.json());

const authService = createAuthService(models);
const authController = createAuthController(authService);

app.use('/api/v1/auth', createAuthRoutes(authController));
app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
