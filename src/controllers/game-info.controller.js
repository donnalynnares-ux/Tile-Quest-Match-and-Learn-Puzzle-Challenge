const gameInfo = require('../config/game-info');

function getGameInfo(req, res) {
  res.json(gameInfo);
}

module.exports = { getGameInfo };