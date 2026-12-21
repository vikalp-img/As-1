import http from 'node:http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import env from './config/env.js';
import logger from './config/logger.js';
import { startJobs, stopJobs } from './jobs/index.js';

let server;
let isShuttingDown = false;

const closeDependencies = async () => {
  stopJobs();
  await disconnectDB();
};

const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.warn(`${signal} received, shutting down gracefully`);

  if (server) {
    server.close(() => {
      closeDependencies()
        .then(() => process.exit(0))
        .catch((error) => {
          logger.error('Shutdown failed', { message: error.message });
          process.exit(1);
        });
    });
  } else {
    try {
      await closeDependencies();
      process.exit(0);
    } catch (error) {
      logger.error('Shutdown failed', { message: error.message });
      process.exit(1);
    }
  }
};

const bootstrap = async () => {
  await connectDB();
  startJobs();

  server = http.createServer(app);
  server.listen(env.PORT, () => {
    logger.info(`${env.APP_NAME} listening on port ${env.PORT} (${env.NODE_ENV})`);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection detected', {
    reason: reason instanceof Error ? reason.message : String(reason)
  });
  shutdown('unhandledRejection');
});
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception detected', { message: error.message, stack: error.stack });
  shutdown('uncaughtException');
});

bootstrap().catch((error) => {
  logger.error('Server bootstrap failed', { message: error.message, stack: error.stack });
  process.exit(1);
});
