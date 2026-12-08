const app = require('./app');
const env = require('./config/env');

app.listen(env.app.port, () => {
  console.log(`Tile Quest API listening on port ${env.app.port}`);
});
