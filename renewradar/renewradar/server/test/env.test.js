import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getConfig } from '../src/config/env.js';

const validEnvironment = {
  MONGO_URI: 'mongodb://127.0.0.1:27017/test',
  JWT_SECRET: 'test-secret-with-more-than-thirty-two-characters',
};

test('parses valid runtime configuration and defaults', () => {
  assert.deepEqual(getConfig(validEnvironment), {
    port: 5000,
    nodeEnv: 'development',
    mongoUri: validEnvironment.MONGO_URI,
    frontendOrigin: 'http://localhost:5173',
    jwtSecret: validEnvironment.JWT_SECRET,
  });
  assert.equal(getConfig({ ...validEnvironment, PORT: '65535', NODE_ENV: 'production' }).port, 65535);
});

test('rejects invalid ports, modes, origins, database URIs, and short JWT secrets', () => {
  for (const PORT of ['0', '65536', '5.5', 'not-a-port']) {
    assert.throws(() => getConfig({ ...validEnvironment, PORT }), /PORT/);
  }
  assert.throws(() => getConfig({ ...validEnvironment, NODE_ENV: 'staging' }), /NODE_ENV/);
  assert.throws(() => getConfig({ ...validEnvironment, MONGO_URI: 'https://db.example' }), /MONGO_URI/);
  assert.throws(() => getConfig({ ...validEnvironment, FRONTEND_ORIGIN: 'http://localhost:5173/app' }), /FRONTEND_ORIGIN/);
  assert.throws(() => getConfig({ ...validEnvironment, JWT_SECRET: 'short' }), /JWT_SECRET/);
});
