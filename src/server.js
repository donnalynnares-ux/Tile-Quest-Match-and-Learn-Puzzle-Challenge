const app = require('./app');
const env = require('./config/env');

const PORT = env.app.port;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});