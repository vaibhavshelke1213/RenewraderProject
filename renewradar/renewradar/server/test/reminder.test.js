import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { once } from 'node:events';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { SMTPServer } from 'smtp-server';
import Subscription from '../src/model.js';
import User from '../src/models/User.js';
import { createRenewalReminderSender, createSmtpTransport } from '../src/services/emailService.js';
import {
  addCalendarDays,
  dateInTimezone,
  hasReminderTimePassed,
  sendDueRenewalReminders,
} from '../src/services/reminderService.js';

let database;
let smtpServer;
let transport;
let sendEmail;
let receivedMessages;

before(async () => {
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());

  receivedMessages = [];
  smtpServer = new SMTPServer({
    authOptional: true,
    disabledCommands: ['AUTH', 'STARTTLS'],
    onData(stream, _session, callback) {
      const chunks = [];
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('end', () => {
        receivedMessages.push(Buffer.concat(chunks).toString('utf8'));
        callback();
      });
    },
  });
  const smtpListener = smtpServer.listen(0, '127.0.0.1');
  await once(smtpListener, 'listening');
  const { port } = smtpListener.address();
  transport = createSmtpTransport({ host: '127.0.0.1', port, secure: false });
  sendEmail = createRenewalReminderSender({
    transport,
    from: 'RenewRadar <reminders@example.test>',
    frontendOrigin: 'http://localhost:8080',
  });
});

beforeEach(async () => {
  receivedMessages.length = 0;
  await Promise.all([Subscription.deleteMany({}), User.deleteMany({})]);
});

after(async () => {
  transport.close();
  await new Promise((resolve, reject) => {
    smtpServer.close((error) => (error ? reject(error) : resolve()));
  });
  await mongoose.disconnect();
  await database.stop();
});

test('calculates the two-day reminder date and honors the configured local send time', () => {
  const beforeNine = new Date('2027-01-13T03:29:00.000Z');
  const atNine = new Date('2027-01-13T03:30:00.000Z');
  const atNineFifteen = new Date('2027-01-13T03:45:00.000Z');

  assert.equal(dateInTimezone(beforeNine, 'Asia/Kolkata'), '2027-01-13');
  assert.equal(addCalendarDays('2027-01-13', 2), '2027-01-15');
  assert.equal(hasReminderTimePassed(beforeNine, 'Asia/Kolkata'), false);
  assert.equal(hasReminderTimePassed(atNine, 'Asia/Kolkata'), true);
  assert.equal(hasReminderTimePassed(atNine, 'Asia/Kolkata', '09:15'), false);
  assert.equal(hasReminderTimePassed(atNineFifteen, 'Asia/Kolkata', '09:15'), true);
});

test('emails each matching renewal through SMTP once and ignores other dates', async () => {
  const user = await User.create({
    name: 'Asha',
    email: 'asha@example.test',
    passwordHash: 'test-hash',
  });
  const laterUser = await User.create({
    name: 'Later Reminder',
    email: 'later@example.test',
    passwordHash: 'test-hash',
    reminderTime: '09:15',
  });
  const dueSubscription = await Subscription.create({
    ownerId: user.id,
    name: 'Streaming Plus',
    amount: 499,
    cycle: 'monthly',
    nextRenewal: new Date('2027-01-15T00:00:00.000Z'),
  });
  const secondDueSubscription = await Subscription.create({
    ownerId: user.id,
    name: 'Cloud Storage',
    amount: 149,
    cycle: 'monthly',
    nextRenewal: new Date('2027-01-15T00:00:00.000Z'),
  });
  await Subscription.create({
    ownerId: user.id,
    name: 'Due Tomorrow',
    amount: 99,
    cycle: 'monthly',
    nextRenewal: new Date('2027-01-14T00:00:00.000Z'),
  });
  await Subscription.create({
    ownerId: user.id,
    name: 'Due Later',
    amount: 199,
    cycle: 'yearly',
    nextRenewal: new Date('2027-01-16T00:00:00.000Z'),
  });
  await Subscription.create({
    ownerId: laterUser.id,
    name: 'Later Email',
    amount: 79,
    cycle: 'monthly',
    nextRenewal: new Date('2027-01-15T00:00:00.000Z'),
  });

  const result = await sendDueRenewalReminders({
    now: new Date('2027-01-13T03:30:00.000Z'),
    timeZone: 'Asia/Kolkata',
    sendEmail,
    logger: { info() {}, warn() {}, error() {} },
  });

  assert.deepEqual(result, { renewalDate: '2027-01-15', sent: 2, failed: 0, skipped: 0 });
  assert.equal(receivedMessages.length, 2);
  assert.ok(receivedMessages.every((message) => /To: asha@example\.test/i.test(message)));
  assert.ok(
    receivedMessages.some((message) =>
      /Subject: Renewal reminder: Streaming Plus renews in 2 days/i.test(message),
    ),
  );
  assert.ok(
    receivedMessages.some((message) =>
      /Subject: Renewal reminder: Cloud Storage renews in 2 days/i.test(message),
    ),
  );
  assert.ok(receivedMessages.every((message) => /2027-01-15/.test(message)));
  assert.equal(
    receivedMessages.some((message) => /later@example\.test/i.test(message)),
    false,
  );
  assert.equal(
    (await Subscription.findById(dueSubscription.id).select('+reminderSentFor')).reminderSentFor,
    '2027-01-15',
  );
  assert.equal(
    (await Subscription.findById(secondDueSubscription.id).select('+reminderSentFor')).reminderSentFor,
    '2027-01-15',
  );

  const secondRun = await sendDueRenewalReminders({
    now: new Date('2027-01-13T03:45:00.000Z'),
    timeZone: 'Asia/Kolkata',
    sendEmail,
    logger: { info() {}, warn() {}, error() {} },
  });
  assert.equal(secondRun.sent, 1);
  assert.equal(receivedMessages.length, 3);
  assert.ok(receivedMessages.some((message) => /To: later@example\.test/i.test(message)));
});

test('leaves failed deliveries eligible for a later retry', async () => {
  const user = await User.create({
    name: 'Retry User',
    email: 'retry@example.test',
    passwordHash: 'test-hash',
  });
  const subscription = await Subscription.create({
    ownerId: user.id,
    name: 'Retry Plan',
    amount: 50,
    cycle: 'monthly',
    nextRenewal: new Date('2027-01-15T00:00:00.000Z'),
  });
  const log = { info() {}, warn() {}, error() {} };
  const failed = await sendDueRenewalReminders({
    now: new Date('2027-01-13T04:30:00.000Z'),
    timeZone: 'Asia/Kolkata',
    sendEmail: async () => {
      throw new Error('SMTP unavailable');
    },
    logger: log,
  });

  assert.equal(failed.failed, 1);
  assert.equal(
    (await Subscription.findById(subscription.id).select('+reminderSentFor')).reminderSentFor,
    undefined,
  );

  const retried = await sendDueRenewalReminders({
    now: new Date('2027-01-13T04:45:00.000Z'),
    timeZone: 'Asia/Kolkata',
    sendEmail,
    logger: log,
  });
  assert.equal(retried.sent, 1);
  assert.equal(
    (await Subscription.findById(subscription.id).select('+reminderSentFor')).reminderSentFor,
    '2027-01-15',
  );
});
