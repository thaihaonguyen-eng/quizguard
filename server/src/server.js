const http = require('http');
const { env, validateEnv } = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');
const { initSocketServer } = require('./sockets');
const { startAutoSubmitJob } = require('./jobs/autoSubmitJob');

async function startServer() {
  validateEnv();
  await connectDB();

  const server = http.createServer(app);
  initSocketServer(server);
  startAutoSubmitJob(60_000);

  server.listen(env.port, () => {
    console.log(`[Server] QuizGuard Backend + Socket.io listening on port ${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Fatal startup error:', err.message);
  process.exit(1);
});
