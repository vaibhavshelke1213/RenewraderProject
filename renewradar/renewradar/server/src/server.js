import app from './app.js';
import { getConfig } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { createGracefulShutdown } from './utils/gracefulShutdown.js';
import { logger } from './utils/logger.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

function listen(port) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port);
    server.once('error', reject);
    server.once('listening', () => resolve(server));
  });
}

async function start() {
  let config;
  try {
    config = getConfig();
  } catch (error) {
    logger.error('configuration_invalid', { message: error.message });
    process.exitCode = 1;
    return;
  }

  let databaseConnected = false;
  try {
    await connectDatabase(config.mongoUri);
    databaseConnected = true;
    const server = await listen(config.port);
    logger.info('server_started', { port: config.port, nodeEnv: config.nodeEnv });

    const shutdown = createGracefulShutdown({ server, disconnectDatabase, logger, timeoutMs: SHUTDOWN_TIMEOUT_MS });
    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    if (databaseConnected) {
      try {
        await disconnectDatabase();
      } catch {
        logger.error('database_cleanup_failed');
      }
    }
    logger.error('startup_failed', { errorName: error.name || 'Error' });
    process.exitCode = 1;
  }
}

await start();
