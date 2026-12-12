import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';

let db;
before(async () => { db = await MongoMemoryServer.create(); await mongoose.connect(db.getUri()); });
after(async () => { await mongoose.disconnect(); await db.stop(); });

const url = '/api/subscriptions';
const sample = { name: 'Music', amount: 1200, cycle: 'yearly', nextRenewal: '2027-01-15' };

test('create, list, update, delete', async () => {
  const { body } = await request(app).post(url).send(sample).expect(201);
  const list = await request(app).get(url).expect(200);
  assert.equal(list.body.monthlyTotal, 100);
  const updated = await request(app).put(`${url}/${body._id}`).send({ amount: 2400 }).expect(200);
  assert.equal(updated.body.amount, 2400);
  await request(app).delete(`${url}/${body._id}`).expect(204);
  await request(app).delete(`${url}/${body._id}`).expect(404);
});

test('rejects bad input', async () => {
  await request(app).post(url).send({}).expect(400);
  await request(app).post(url).send({ ...sample, amount: -5 }).expect(400);
  await request(app).post(url).send({ ...sample, cycle: 'weekly' }).expect(400);
  await request(app).put(`${url}/abc`).send(sample).expect(400);
  await request(app).post(url).type('json').send('{oops').expect(400);
});
