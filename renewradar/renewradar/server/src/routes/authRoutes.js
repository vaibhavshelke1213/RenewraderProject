import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { currentUser, login, register, updateReminderTime } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const authRoutes = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Try again later.', code: 'RATE_LIMITED' },
});

authRoutes.post('/register', loginLimiter, register);
authRoutes.post('/login', loginLimiter, login);
authRoutes.get('/me', requireAuth, currentUser);
authRoutes.put('/reminder-time', requireAuth, updateReminderTime);

export default authRoutes;
