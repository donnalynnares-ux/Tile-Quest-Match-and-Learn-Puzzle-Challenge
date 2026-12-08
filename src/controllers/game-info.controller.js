const gameInfo = require('../config/game-info');

function getGameInfo(req, res) {
  return res.json(gameInfo);
}

module.exports = { getGameInfo };