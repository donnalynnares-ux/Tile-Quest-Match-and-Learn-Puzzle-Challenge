const { matchedData } = require('express-validator');
const gameplayService = require('../services/gameplay.service');

async function currentQuestion(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const question = await gameplayService.currentQuestion(code, req.user);
  res.status(200).json(question);
}

async function answer(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { question_id, choice_id } = matchedData(req, { locations: ['body'] });
  const result = await gameplayService.answer(code, question_id, choice_id, req.user);
  res.status(201).json(result);
}

async function leaderboard(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { limit = 10 } = matchedData(req, { locations: ['query'] });
  const players = await gameplayService.leaderboard(code, limit);
  res.status(200).json(players);
}

module.exports = { currentQuestion, answer, leaderboard };
