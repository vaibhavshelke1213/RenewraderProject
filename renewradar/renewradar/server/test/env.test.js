import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getConfig } from '../src/config/env.js';

const validEnvironment = {
  MONGO_URI: 'mongodb://127.0.0.1:27017/test',
  JWT_SECRET: 'test-secret-with-more-than-thirty-two-characters',
  SMTP_USER: 'reminders@example.test',
  SMTP_APP_PASSWORD: 'test-app-password',
};

test('parses valid runtime configuration and defaults', () => {
  assert.deepEqual(getConfig({ ...validEnvironment, SMTP_USER: '', SMTP_APP_PASSWORD: '' }), {
    port: 5000,
    nodeEnv: 'development',
    mongoUri: validEnvironment.MONGO_URI,
    frontendOrigin: 'http://localhost:5173',
    jwtSecret: validEnvironment.JWT_SECRET,
    smtp: null,
    reminderTimezone: 'Asia/Kolkata',
  });
  assert.deepEqual(
    getConfig({
      ...validEnvironment,
      SMTP_HOST: 'smtp.example.test',
      SMTP_PORT: '587',
      SMTP_SECURE: 'false',
      SMTP_FROM: 'RenewRadar <renewradar@example.test>',
    }).smtp,
    {
      host: 'smtp.example.test',
      port: 587,
      secure: false,
      user: validEnvironment.SMTP_USER,
      password: validEnvironment.SMTP_APP_PASSWORD,
      from: 'RenewRadar <renewradar@example.test>',
    },
  );
  assert.equal(getConfig({ ...validEnvironment, PORT: '65535', NODE_ENV: 'production' }).port, 65535);
});

test('rejects invalid ports, modes, origins, partial email settings, timezones, and short JWT secrets', () => {
  for (const PORT of ['0', '65536', '5.5', 'not-a-port']) {
    assert.throws(() => getConfig({ ...validEnvironment, PORT }), /PORT/);
  }
  assert.throws(() => getConfig({ ...validEnvironment, NODE_ENV: 'staging' }), /NODE_ENV/);
  assert.throws(() => getConfig({ ...validEnvironment, MONGO_URI: 'https://db.example' }), /MONGO_URI/);
  assert.throws(
    () => getConfig({ ...validEnvironment, FRONTEND_ORIGIN: 'http://localhost:5173/app' }),
    /FRONTEND_ORIGIN/,
  );
  assert.throws(() => getConfig({ ...validEnvironment, JWT_SECRET: 'short' }), /JWT_SECRET/);
  assert.throws(
    () => getConfig({ ...validEnvironment, SMTP_APP_PASSWORD: '' }),
    /SMTP_USER and SMTP_APP_PASSWORD/,
  );
  assert.throws(() => getConfig({ ...validEnvironment, SMTP_PORT: '70000' }), /SMTP_PORT/);
  assert.throws(() => getConfig({ ...validEnvironment, SMTP_SECURE: 'sometimes' }), /SMTP_SECURE/);
  assert.throws(
    () => getConfig({ ...validEnvironment, REMINDER_TIMEZONE: 'Mars/Olympus' }),
    /REMINDER_TIMEZONE/,
  );
});
