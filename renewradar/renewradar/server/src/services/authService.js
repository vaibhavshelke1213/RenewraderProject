import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_AUDIENCE, JWT_ISSUER } from '../config/auth.js';
import User from '../models/User.js';

const SALT_ROUNDS = 12;

export class AuthServiceError extends Error {
  constructor(message, statusCode, code) {
    super(message);
    this.name = 'AuthServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters');
  }
  return secret;
}

function createToken(user) {
  return jwt.sign({ sub: user.id }, jwtSecret(), {
    algorithm: 'HS256',
    audience: JWT_AUDIENCE,
    expiresIn: '1h',
    issuer: JWT_ISSUER,
  });
}

function toPublicUser(user) {
  return { id: user.id, name: user.name, email: user.email, reminderTime: user.reminderTime ?? '09:00' };
}

export async function registerUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const user = await User.create({ name, email, passwordHash });
    return { user: toPublicUser(user), token: createToken(user) };
  } catch (error) {
    if (error.code === 11000) {
      throw new AuthServiceError('An account with that email already exists', 409, 'EMAIL_IN_USE');
    }
    throw error;
  }
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AuthServiceError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }
  return { user: toPublicUser(user), token: createToken(user) };
}

export async function getPublicUser(userId) {
  const user = await User.findById(userId).select('name email reminderTime');
  return user ? toPublicUser(user) : null;
}

export async function updateUserReminderTime(userId, reminderTime) {
  const user = await User.findByIdAndUpdate(
    userId,
    { reminderTime },
    { new: true, runValidators: true },
  ).select('name email reminderTime');
  return user ? toPublicUser(user) : null;
}
