import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import Subscription from '../src/model.js';
import User from '../src/models/User.js';
import { MAX_SUBSCRIPTION_AMOUNT } from '../src/utils/subscriptionValidator.js';
import { JWT_AUDIENCE, JWT_ISSUER } from '../src/config/auth.js';

let db;
let token;
const testSecret = 'test-secret-with-more-than-thirty-two-characters';
process.env.JWT_SECRET = testSecret;
before(async () => {
  db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
});
beforeEach(async () => {
  await Promise.all([Subscription.deleteMany({}), User.deleteMany({})]);
  await User.init();
  const user = await User.create({
    name: 'Test User',
    email: 'test@example.com',
    passwordHash: await bcrypt.hash('test-password-123', 4),
  });
  token = jwt.sign({ sub: user.id }, testSecret, {
    algorithm: 'HS256',
    audience: JWT_AUDIENCE,
    expiresIn: '1h',
    issuer: JWT_ISSUER,
  });
});
after(async () => {
  await mongoose.disconnect();
  await db.stop();
});

const url = '/api/subscriptions';
const sample = { name: 'Music', amount: 1200, cycle: 'yearly', nextRenewal: '2027-01-15' };

test('reports API health without authentication', async () => {
  const { body } = await request(app).get('/api/health').expect(200);
  assert.deepEqual(body, { status: 'ok' });
});

function apiRequest(method, path) {
  return apiRequestWithToken(method, path, token);
}

function apiRequestWithToken(method, path, bearerToken) {
  return request(app)[method](path).set('Authorization', `Bearer ${bearerToken}`);
}

async function createUserToken(email) {
  const user = await User.create({
    name: 'Other User',
    email,
    passwordHash: await bcrypt.hash('test-password-123', 4),
  });
  return jwt.sign({ sub: user.id }, testSecret, {
    algorithm: 'HS256',
    audience: JWT_AUDIENCE,
    expiresIn: '1h',
    issuer: JWT_ISSUER,
  });
}

async function createSubscription(overrides = {}) {
  const { body } = await apiRequest('post', url)
    .send({ ...sample, ...overrides })
    .expect(201);
  return body;
}

test('creates a valid subscription and applies the monthly cycle default', async () => {
  const created = await createSubscription({ cycle: undefined });
  assert.equal(created.name, sample.name);
  assert.equal(created.amount, sample.amount);
  assert.equal(created.cycle, 'monthly');
  assert.equal(created.nextRenewal, '2027-01-15T00:00:00.000Z');
  assert.equal(created.reminderAt, '2027-01-13T03:30:00.000Z');
});

test('rejects missing required fields, blank names, and invalid amounts', async () => {
  await apiRequest('post', url).send({}).expect(400);
  await apiRequest('post', url)
    .send({ ...sample, name: '   ' })
    .expect(400);
  await apiRequest('post', url)
    .send({ ...sample, amount: -5 })
    .expect(400);
  await apiRequest('post', url)
    .send({ ...sample, amount: 0 })
    .expect(400);
  await apiRequest('post', url)
    .send({ ...sample, amount: 'Infinity' })
    .expect(400);
});

test('rejects unsupported cycles and invalid or non-date-only renewal dates', async () => {
  await apiRequest('post', url)
    .send({ ...sample, cycle: 'weekly' })
    .expect(400);
  await apiRequest('post', url)
    .send({ ...sample, nextRenewal: '2025-02-29' })
    .expect(400);
  await apiRequest('post', url)
    .send({ ...sample, nextRenewal: '2025-02-28T00:00:00Z' })
    .expect(400);
});

test('accepts custom reminder date-times and rejects invalid timestamps', async () => {
  const custom = await apiRequest('post', url)
    .send({ ...sample, reminderAt: '2027-01-12T14:06:00.000Z' })
    .expect(201);
  assert.equal(custom.body.reminderAt, '2027-01-12T14:06:00.000Z');

  for (const reminderAt of [
    '2027-01-12',
    '2027-02-30T04:45:00.000Z',
    '2027-01-12T14:06:30.000Z',
    '2027-01-12T14:06:00.000+00:00',
  ]) {
    await apiRequest('post', url)
      .send({ ...sample, reminderAt })
      .expect(400);
  }
});

test('rejects amounts above the documented maximum', async () => {
  await createSubscription({ amount: MAX_SUBSCRIPTION_AMOUNT });
  await apiRequest('post', url)
    .send({ ...sample, amount: MAX_SUBSCRIPTION_AMOUNT + 0.01 })
    .expect(400);
});

test('rejects unexpected and protected fields on create', async () => {
  for (const field of [
    '_id',
    'createdAt',
    'updatedAt',
    'ownerId',
    'userId',
    'reminderSentFor',
    '$set',
    'unexpected',
  ]) {
    await apiRequest('post', url)
      .send({ ...sample, [field]: 'attacker-value' })
      .expect(400);
  }
  await apiRequest('post', url)
    .set('Content-Type', 'application/json')
    .send(
      '{"name":"Music","amount":1200,"cycle":"yearly","nextRenewal":"2027-01-15","__proto__":{"ownerId":"foreign"}}',
    )
    .expect(400);
});

test('returns an empty list and zero monthly total', async () => {
  const { body } = await apiRequest('get', url).expect(200);
  assert.deepEqual(body.items, []);
  assert.equal(body.monthlyTotal, 0);
});

test('requires authentication before all subscription operations', async () => {
  await request(app).get(url).expect(401);
  await request(app).post(url).send(sample).expect(401);
  await request(app).put(`${url}/507f1f77bcf86cd799439011`).send({ amount: 10 }).expect(401);
  await request(app).delete(`${url}/507f1f77bcf86cd799439011`).expect(401);
});

test('registers a user without returning a password hash', async () => {
  const { body } = await request(app)
    .post('/api/auth/register')
    .send({ name: ' New User ', email: 'NEW@example.com', password: 'secure-password' })
    .expect(201);
  assert.equal(body.user.name, 'New User');
  assert.equal(body.user.email, 'new@example.com');
  assert.equal(typeof body.token, 'string');
  assert.equal(Object.hasOwn(body.user, 'passwordHash'), false);

  const stored = await User.findOne({ email: 'new@example.com' }).select('+passwordHash');
  assert.notEqual(stored.passwordHash, 'secure-password');
});

test('rejects duplicate email and invalid or unexpected registration input', async () => {
  const registration = { name: 'New User', email: 'new@example.com', password: 'secure-password' };
  await request(app).post('/api/auth/register').send(registration).expect(201);
  await request(app).post('/api/auth/register').send(registration).expect(409);
  await request(app)
    .post('/api/auth/register')
    .send({ ...registration, password: 'short' })
    .expect(400);
  await request(app)
    .post('/api/auth/register')
    .send({ ...registration, email: 'invalid' })
    .expect(400);
  await request(app)
    .post('/api/auth/register')
    .send({ ...registration, passwordHash: 'untrusted' })
    .expect(400);
});

test('logs in, returns the current user, and rejects incorrect credentials', async () => {
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: ' TEST@example.com ', password: 'test-password-123' })
    .expect(200);
  assert.equal(login.body.user.email, 'test@example.com');
  assert.equal(Object.hasOwn(login.body.user, 'passwordHash'), false);

  const currentUser = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${login.body.token}`)
    .expect(200);
  assert.equal(currentUser.body.user.id, login.body.user.id);
  await request(app)
    .post('/api/auth/login')
    .send({ email: 'test@example.com', password: 'wrong-password' })
    .expect(401);
});

test('rejects missing, invalid, and expired authentication tokens', async () => {
  await request(app).get('/api/auth/me').expect(401);
  await request(app).get('/api/auth/me').set('Authorization', 'Bearer invalid-token').expect(401);
  const expired = jwt.sign({ sub: new mongoose.Types.ObjectId().toString() }, testSecret, {
    algorithm: 'HS256',
    audience: JWT_AUDIENCE,
    expiresIn: '-1s',
    issuer: JWT_ISSUER,
  });
  const response = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${expired}`)
    .expect(401);
  assert.equal(response.body.code, 'TOKEN_EXPIRED');

  const wrongIssuer = jwt.sign({ sub: new mongoose.Types.ObjectId().toString() }, testSecret, {
    algorithm: 'HS256',
    audience: JWT_AUDIENCE,
    expiresIn: '1h',
    issuer: 'untrusted-issuer',
  });
  const wrongIssuerResponse = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${wrongIssuer}`)
    .expect(401);
  assert.equal(wrongIssuerResponse.body.code, 'INVALID_TOKEN');

  const wrongAudience = jwt.sign({ sub: new mongoose.Types.ObjectId().toString() }, testSecret, {
    algorithm: 'HS256',
    audience: 'untrusted-audience',
    expiresIn: '1h',
    issuer: JWT_ISSUER,
  });
  const wrongAudienceResponse = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${wrongAudience}`)
    .expect(401);
  assert.equal(wrongAudienceResponse.body.code, 'INVALID_TOKEN');
});

test('isolates subscription lists, totals, updates, and deletes between users', async () => {
  const owned = await createSubscription({ amount: 42, cycle: 'monthly' });
  const otherToken = await createUserToken('other@example.com');

  const otherList = await apiRequestWithToken('get', url, otherToken).expect(200);
  assert.deepEqual(otherList.body.items, []);
  assert.equal(otherList.body.monthlyTotal, 0);
  await apiRequestWithToken('put', `${url}/${owned._id}`, otherToken).send({ amount: 1 }).expect(404);
  await apiRequestWithToken('delete', `${url}/${owned._id}`, otherToken).expect(404);

  const ownerList = await apiRequest('get', url).expect(200);
  assert.equal(ownerList.body.items.length, 1);
  assert.equal(ownerList.body.monthlyTotal, 42);
  assert.equal(ownerList.body.items[0]._id, owned._id);
});

test('does not expose existing ownerless legacy records', async () => {
  await createSubscription({ amount: 42, cycle: 'monthly' });
  await Subscription.collection.insertOne({
    name: 'Legacy data',
    amount: 999,
    cycle: 'monthly',
    nextRenewal: new Date('2027-01-15T00:00:00.000Z'),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const { body } = await apiRequest('get', url).expect(200);
  assert.equal(body.items.length, 1);
  assert.equal(body.items[0].name, 'Music');
  assert.equal(body.monthlyTotal, 42);
});

test('sorts by renewal date ascending by default and descending when requested', async () => {
  await createSubscription({ name: 'Later', nextRenewal: '2027-03-01' });
  await createSubscription({ name: 'Earlier', nextRenewal: '2027-01-01' });

  const ascending = await apiRequest('get', url).expect(200);
  assert.deepEqual(
    ascending.body.items.map((item) => item.name),
    ['Earlier', 'Later'],
  );
  const descending = await apiRequest('get', `${url}?sort=desc`).expect(200);
  assert.deepEqual(
    descending.body.items.map((item) => item.name),
    ['Later', 'Earlier'],
  );
  await apiRequest('get', `${url}?sort=random`).expect(400);
});

test('uses a stable id tie-breaker for identical renewal dates', async () => {
  const first = await createSubscription({ name: 'Same date A', nextRenewal: '2027-01-15' });
  const second = await createSubscription({ name: 'Same date B', nextRenewal: '2027-01-15' });
  const { body } = await apiRequest('get', url).expect(200);
  const ids = body.items.map((item) => item._id);
  assert.deepEqual(ids, [first._id, second._id].sort());
});

test('calculates monthly equivalents for mixed cycles and decimal amounts', async () => {
  await createSubscription({ amount: 10.01, cycle: 'monthly' });
  await createSubscription({ name: 'Yearly', amount: 12.35, cycle: 'yearly' });
  const { body } = await apiRequest('get', url).expect(200);
  assert.equal(body.monthlyTotal, 11.04);
});

test('rounds the total to two decimal places and supports a large valid amount', async () => {
  await createSubscription({ amount: 0.01, cycle: 'monthly' });
  await createSubscription({ name: 'Large yearly', amount: MAX_SUBSCRIPTION_AMOUNT, cycle: 'yearly' });
  const { body } = await apiRequest('get', url).expect(200);
  assert.equal(body.monthlyTotal, 833333.34);
});

test('updates complete and partial subscription data while retaining untouched fields', async () => {
  const created = await createSubscription();
  const complete = await apiRequest('put', `${url}/${created._id}`)
    .send({ name: 'Video', amount: 75, cycle: 'monthly', nextRenewal: '2027-02-15' })
    .expect(200);
  assert.equal(complete.body.name, 'Video');
  assert.equal(complete.body.cycle, 'monthly');
  assert.equal(complete.body.reminderAt, '2027-02-13T03:30:00.000Z');

  const customizedReminder = await apiRequest('put', `${url}/${created._id}`)
    .send({ reminderAt: '2027-02-11T04:45:00.000Z' })
    .expect(200);
  assert.equal(customizedReminder.body.reminderAt, '2027-02-11T04:45:00.000Z');

  const partial = await apiRequest('put', `${url}/${created._id}`).send({ amount: 80 }).expect(200);
  assert.equal(partial.body.amount, 80);
  assert.equal(partial.body.name, 'Video');
  assert.equal(partial.body.cycle, 'monthly');
  assert.equal(partial.body.nextRenewal, '2027-02-15T00:00:00.000Z');
  assert.equal(partial.body.reminderAt, '2027-02-11T04:45:00.000Z');
});

test('rejects invalid or protected fields and empty updates', async () => {
  const created = await createSubscription();
  await apiRequest('put', `${url}/${created._id}`).send({}).expect(400);
  await apiRequest('put', `${url}/${created._id}`).send({ amount: -1 }).expect(400);
  await apiRequest('put', `${url}/${created._id}`).send({ nextRenewal: '2023-02-29' }).expect(400);
  for (const field of ['_id', 'createdAt', 'updatedAt', 'ownerId', 'userId', 'reminderSentFor', '$set']) {
    await apiRequest('put', `${url}/${created._id}`)
      .send({ [field]: 'attacker-value' })
      .expect(400);
  }
});

test('returns 404 for valid but missing IDs and 400 for malformed ObjectIds', async () => {
  const missingId = new mongoose.Types.ObjectId().toString();
  await apiRequest('put', `${url}/${missingId}`).send({ amount: 10 }).expect(404);
  await apiRequest('delete', `${url}/${missingId}`).expect(404);
  await apiRequest('put', `${url}/abc`).send({ amount: 10 }).expect(400);
  await apiRequest('delete', `${url}/abc`).expect(400);
});

test('deletes a subscription and removes it from the monthly total', async () => {
  const created = await createSubscription({ amount: 30, cycle: 'monthly' });
  const yearly = await createSubscription({ name: 'Yearly', amount: 120, cycle: 'yearly' });
  const { body: beforeDelete } = await apiRequest('get', url).expect(200);
  assert.equal(beforeDelete.monthlyTotal, 40);

  await apiRequest('delete', `${url}/${created._id}`).expect(204);
  assert.equal(await Subscription.countDocuments(), 1);
  const { body: afterDelete } = await apiRequest('get', url).expect(200);
  assert.equal(afterDelete.monthlyTotal, 10);
  await apiRequest('delete', `${url}/${yearly._id}`).expect(204);
  await apiRequest('get', url).then(({ body }) => assert.equal(body.monthlyTotal, 0));
});

test('rejects malformed JSON', async () => {
  await apiRequest('post', url).type('json').send('{oops').expect(400);
});
