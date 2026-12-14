import jwt from 'jsonwebtoken';
import { JWT_AUDIENCE, JWT_ISSUER } from '../config/auth.js';

function authenticationError(res, message, code = 'AUTH_REQUIRED') {
  return res.status(401).json({ error: message, code });
}

export function requireAuth(req, res, next) {
  const authorization = req.get('authorization') || '';
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization);
  if (!match) return authenticationError(res, 'Authentication is required');

  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32)
    return res.status(500).json({ error: 'Authentication is not configured' });

  try {
    const payload = jwt.verify(match[1], secret, {
      algorithms: ['HS256'],
      audience: JWT_AUDIENCE,
      issuer: JWT_ISSUER,
    });
    if (typeof payload !== 'object' || typeof payload.sub !== 'string') {
      return authenticationError(res, 'Invalid authentication token', 'INVALID_TOKEN');
    }
    req.user = { id: payload.sub };
    return next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return authenticationError(res, 'Authentication token has expired', 'TOKEN_EXPIRED');
    }
    return authenticationError(res, 'Invalid authentication token', 'INVALID_TOKEN');
  }
}
