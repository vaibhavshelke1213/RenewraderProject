import express from 'express';
import mongoose from 'mongoose';
import Subscription from './model.js';

const app = express();
app.use(express.json({ limit: '10kb' }));

// Whitelist fields so clients cannot set _id or timestamps
const pick = ({ name, amount, cycle, nextRenewal } = {}) =>
  JSON.parse(JSON.stringify({ name, amount, cycle, nextRenewal }));

const notFound = (res) => res.status(404).json({ error: 'Subscription not found' });

app.get('/api/subscriptions', async (req, res) => {
  const items = await Subscription.find().sort({ nextRenewal: 1 });
  const monthlyTotal = items.reduce((sum, s) => sum + (s.cycle === 'yearly' ? s.amount / 12 : s.amount), 0);
  res.json({ items, monthlyTotal: Math.round(monthlyTotal * 100) / 100 });
});

app.post('/api/subscriptions', async (req, res) => {
  res.status(201).json(await Subscription.create(pick(req.body)));
});

app.put('/api/subscriptions/:id', async (req, res) => {
  const doc = await Subscription.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
  doc ? res.json(doc) : notFound(res);
});

app.delete('/api/subscriptions/:id', async (req, res) => {
  (await Subscription.findByIdAndDelete(req.params.id)) ? res.status(204).end() : notFound(res);
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Route not found' }));

// Express 5 forwards rejected promises here
app.use((err, req, res, next) => {
  if (err instanceof mongoose.Error.ValidationError)
    return res.status(400).json({ error: Object.values(err.errors).map((e) => e.kind === 'Number' || e.kind === 'date' ? `${e.path} is invalid` : e.message).join(', ') });
  if (err instanceof mongoose.Error.CastError) return res.status(400).json({ error: `Invalid ${err.path}` });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

export default app;
