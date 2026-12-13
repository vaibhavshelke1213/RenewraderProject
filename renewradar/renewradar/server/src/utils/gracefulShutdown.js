export function createGracefulShutdown({
  server,
  disconnectDatabase,
  logger,
  stopBackgroundTasks = () => {},
  timeoutMs = 10_000,
}) {
  let started = false;

  return async function shutdown(signal) {
    if (started) return;
    started = true;
    logger.info('shutdown_started', { signal });
    stopBackgroundTasks();

    const timeout = setTimeout(() => {
      logger.warn('shutdown_timeout');
      server.closeAllConnections();
    }, timeoutMs);
    timeout.unref();

    let shutdownError;
    try {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    } catch (error) {
      shutdownError = error;
    }

    try {
      await disconnectDatabase();
      if (shutdownError) throw shutdownError;
      logger.info('shutdown_complete');
      process.exitCode = 0;
    } catch (error) {
      logger.error('shutdown_failed', { errorName: error.name || 'Error' });
      process.exitCode = 1;
    } finally {
      clearTimeout(timeout);
    }
  };
}
