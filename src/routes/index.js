'use strict';

const express = require('express');
const currentUser = require('../middlewares/current-user');
const hubKey = require('../middlewares/hub-key');
const resultsService = require('../services/results.service');
const authRoutes = require('./auth.routes');
const healthRoutes = require('./health.routes');

const router = express.Router();

router.use(currentUser);

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);

router.get('/results', hubKey, async (req, res, next) => {
  try {
    const data = await resultsService.getResults(); // match your service's actual method name
    const results = Array.isArray(data) ? data : (data.results || data.data || []);
    return res.status(200).json({ results });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;