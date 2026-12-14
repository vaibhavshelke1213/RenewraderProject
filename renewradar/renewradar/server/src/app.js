import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import Subscription from './model.js';
import { mapSubscriptionInput } from './utils/subscriptionMapper.js';
import { SubscriptionInputError } from './utils/subscriptionValidator.js';
import authRoutes from './routes/authRoutes.js';
import { requireAuth } from './middleware/authMiddleware.js';
import { AuthInputError } from './validators/authValidator.js';
import { AuthServiceError } from './services/authService.js';
import { logger } from './utils/logger.js';

const app = express();
const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: '10kb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/subscriptions', requireAuth);

const notFound = (res) => res.status(404).json({ error: 'Subscription not found' });
const invalidId = (id) => !mongoose.isObjectIdOrHexString(id);

app.get('/api/subscriptions', async (req, res) => {
  const order = req.query.sort ?? 'asc';
  if (!['asc', 'desc'].includes(order)) {
    return res.status(400).json({ error: 'Sort must be asc or desc' });
  }
  const direction = order === 'desc' ? -1 : 1;
  const items = await Subscription.find({ ownerId: req.user.id }).sort({
    nextRenewal: direction,
    _id: direction,
  });
  const monthlyTotal = items.reduce((sum, s) => sum + (s.cycle === 'yearly' ? s.amount / 12 : s.amount), 0);
  res.json({ items, monthlyTotal: Math.round(monthlyTotal * 100) / 100 });
});

app.post('/api/subscriptions', async (req, res) => {
  res
    .status(201)
    .json(await Subscription.create({ ...mapSubscriptionInput(req.body), ownerId: req.user.id }));
});

app.put('/api/subscriptions/:id', async (req, res) => {
  if (invalidId(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
  const input = mapSubscriptionInput(req.body, { partial: true });
  const doc = await Subscription.findOneAndUpdate({ _id: req.params.id, ownerId: req.user.id }, input, {
    new: true,
    runValidators: true,
  });
  doc ? res.json(doc) : notFound(res);
});

app.delete('/api/subscriptions/:id', async (req, res) => {
  if (invalidId(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
  (await Subscription.findOneAndDelete({ _id: req.params.id, ownerId: req.user.id }))
    ? res.status(204).end()
    : notFound(res);
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Route not found' }));

// Express 5 forwards rejected promises here
app.use((err, req, res, _next) => {
  if (err instanceof SubscriptionInputError)
    return res.status(err.statusCode).json({ error: err.message, code: err.code });
  if (err instanceof AuthInputError || err instanceof AuthServiceError) {
    return res.status(err.statusCode).json({ error: err.message, code: err.code });
  }
  if (err instanceof mongoose.Error.ValidationError)
    return res.status(400).json({
      error: Object.values(err.errors)
        .map((e) => (e.kind === 'Number' || e.kind === 'date' ? `${e.path} is invalid` : e.message))
        .join(', '),
    });
  if (err instanceof mongoose.Error.CastError) return res.status(400).json({ error: `Invalid ${err.path}` });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large' });
  logger.error('request_error', {
    method: req.method,
    route: req.route?.path || req.path,
    errorName: err.name || 'Error',
  });
  res.status(500).json({ error: 'Something went wrong on the server' });
});

export default app;
