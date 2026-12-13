import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGracefulShutdown } from '../src/utils/gracefulShutdown.js';

test('graceful shutdown closes the server once before disconnecting MongoDB', async () => {
  let closeCallback;
  let closeCount = 0;
  let disconnectCount = 0;
  const events = [];
  const server = {
    close(callback) {
      closeCount += 1;
      closeCallback = callback;
    },
    closeAllConnections() {
      events.push('forced-close');
    },
  };
  const shutdown = createGracefulShutdown({
    server,
    disconnectDatabase: async () => {
      disconnectCount += 1;
    },
    stopBackgroundTasks: () => events.push('stop-background-tasks'),
    logger: {
      info: (event) => events.push(event),
      warn: (event) => events.push(event),
      error: (event) => events.push(event),
    },
    timeoutMs: 1_000,
  });

  const originalExitCode = process.exitCode;
  const shuttingDown = shutdown('SIGTERM');
  await shutdown('SIGINT');
  assert.equal(closeCount, 1);
  assert.ok(events.indexOf('shutdown_started') < events.indexOf('stop-background-tasks'));
  assert.equal(disconnectCount, 0);
  closeCallback();
  await shuttingDown;

  assert.equal(disconnectCount, 1);
  assert.ok(events.indexOf('shutdown_started') < events.indexOf('shutdown_complete'));
  assert.equal(process.exitCode, 0);
  process.exitCode = originalExitCode;
});

test('shutdown timeout force-closes active connections', async () => {
  let closeCallback;
  let forcedCloseCount = 0;
  const server = {
    close(callback) {
      closeCallback = callback;
    },
    closeAllConnections() {
      forcedCloseCount += 1;
      closeCallback();
    },
  };
  const shutdown = createGracefulShutdown({
    server,
    disconnectDatabase: async () => {},
    logger: { info() {}, warn() {}, error() {} },
    timeoutMs: 5,
  });

  const originalExitCode = process.exitCode;
  await shutdown('SIGTERM');
  assert.equal(forcedCloseCount, 1);
  assert.equal(process.exitCode, 0);
  process.exitCode = originalExitCode;
});
