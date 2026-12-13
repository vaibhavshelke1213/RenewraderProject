import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { once } from 'node:events';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { SMTPServer } from 'smtp-server';
import Subscription from '../src/model.js';
import User from '../src/models/User.js';
import { createRenewalReminderSender, createSmtpTransport } from '../src/services/emailService.js';
import { sendDueRenewalReminders } from '../src/services/reminderService.js';
import { backfillSubscriptionReminders } from '../src/services/subscriptionReminderMigration.js';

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

test('backfills legacy subscriptions without resending past or previously sent reminders', async () => {
  const futureId = new mongoose.Types.ObjectId();
  const pastId = new mongoose.Types.ObjectId();
  const previouslySentId = new mongoose.Types.ObjectId();
  await Subscription.collection.insertMany([
    {
      _id: futureId,
      name: 'Future',
      amount: 10,
      cycle: 'monthly',
      nextRenewal: new Date('2027-01-15T00:00:00.000Z'),
    },
    {
      _id: pastId,
      name: 'Past',
      amount: 10,
      cycle: 'monthly',
      nextRenewal: new Date('2027-01-10T00:00:00.000Z'),
    },
    {
      _id: previouslySentId,
      name: 'Previously sent',
      amount: 10,
      cycle: 'monthly',
      nextRenewal: new Date('2027-01-15T00:00:00.000Z'),
      reminderSentFor: '2027-01-15',
    },
  ]);
  const logger = { info() {} };
  const now = new Date('2027-01-12T00:00:00.000Z');

  assert.equal(await backfillSubscriptionReminders({ now, logger }), 3);
  assert.equal(await backfillSubscriptionReminders({ now, logger }), 0);

  const future = await Subscription.findById(futureId).select('+reminderSentFor');
  assert.equal(future.reminderAt.toISOString(), '2027-01-13T03:30:00.000Z');
  assert.equal(future.reminderSentFor, undefined);
  const past = await Subscription.findById(pastId).select('+reminderSentFor');
  assert.equal(past.reminderAt.toISOString(), '2027-01-08T03:30:00.000Z');
  assert.equal(past.reminderSentFor.toISOString(), past.reminderAt.toISOString());
  const previouslySent = await Subscription.findById(previouslySentId).select('+reminderSentFor');
  assert.equal(previouslySent.reminderSentFor.toISOString(), previouslySent.reminderAt.toISOString());
});

test('sends each subscription at its own absolute reminder date and time', async () => {
  const user = await User.create({
    name: 'Asha',
    email: 'asha@example.test',
    passwordHash: 'test-hash',
  });
  const firstReminderAt = new Date('2027-01-13T03:30:00.000Z');
  const secondReminderAt = new Date('2027-01-13T04:45:00.000Z');
  const firstSubscription = await Subscription.create({
    ownerId: user.id,
    name: 'Streaming Plus',
    amount: 499,
    cycle: 'monthly',
    nextRenewal: new Date('2027-01-15T00:00:00.000Z'),
    reminderAt: firstReminderAt,
  });
  const secondSubscription = await Subscription.create({
    ownerId: user.id,
    name: 'Cloud Storage',
    amount: 149,
    cycle: 'monthly',
    nextRenewal: new Date('2027-01-15T00:00:00.000Z'),
    reminderAt: secondReminderAt,
  });

  const firstRun = await sendDueRenewalReminders({
    now: firstReminderAt,
    timeZone: 'Asia/Kolkata',
    sendEmail,
    logger: { info() {}, warn() {}, error() {} },
  });

  assert.deepEqual(firstRun, { sent: 1, failed: 0, skipped: 0 });
  assert.equal(receivedMessages.length, 1);
  assert.match(receivedMessages[0], /To: asha@example\.test/i);
  assert.match(receivedMessages[0], /Subject: Renewal reminder: Streaming Plus renews on 2027-01-15/i);
  assert.match(receivedMessages[0], /scheduled for 13 Jan 2027, 9:00 am/i);
  assert.equal(
    (await Subscription.findById(firstSubscription.id).select('+reminderSentFor')).reminderSentFor.getTime(),
    firstReminderAt.getTime(),
  );
  assert.equal(
    (await Subscription.findById(secondSubscription.id).select('+reminderSentFor')).reminderSentFor,
    undefined,
  );

  const secondRun = await sendDueRenewalReminders({
    now: secondReminderAt,
    timeZone: 'Asia/Kolkata',
    sendEmail,
    logger: { info() {}, warn() {}, error() {} },
  });
  assert.deepEqual(secondRun, { sent: 1, failed: 0, skipped: 0 });
  assert.equal(receivedMessages.length, 2);
  assert.match(receivedMessages[1], /Subject: Renewal reminder: Cloud Storage renews on 2027-01-15/i);

  const duplicateRun = await sendDueRenewalReminders({
    now: new Date('2027-01-13T05:00:00.000Z'),
    timeZone: 'Asia/Kolkata',
    sendEmail,
    logger: { info() {}, warn() {}, error() {} },
  });
  assert.deepEqual(duplicateRun, { sent: 0, failed: 0, skipped: 0 });
  assert.equal(receivedMessages.length, 2);
});

test('leaves failed deliveries eligible for a later retry', async () => {
  const user = await User.create({
    name: 'Retry User',
    email: 'retry@example.test',
    passwordHash: 'test-hash',
  });
  const reminderAt = new Date('2027-01-13T03:30:00.000Z');
  const subscription = await Subscription.create({
    ownerId: user.id,
    name: 'Retry Plan',
    amount: 50,
    cycle: 'monthly',
    nextRenewal: new Date('2027-01-15T00:00:00.000Z'),
    reminderAt,
  });
  const log = { info() {}, warn() {}, error() {} };
  const failed = await sendDueRenewalReminders({
    now: reminderAt,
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
    now: new Date(reminderAt.getTime() + 15 * 60 * 1000),
    timeZone: 'Asia/Kolkata',
    sendEmail,
    logger: log,
  });
  assert.equal(retried.sent, 1);
  assert.equal(
    (await Subscription.findById(subscription.id).select('+reminderSentFor')).reminderSentFor.getTime(),
    reminderAt.getTime(),
  );
});
