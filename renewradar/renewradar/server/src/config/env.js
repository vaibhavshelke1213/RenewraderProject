const DEFAULT_MONGO_URI = 'mongodb://127.0.0.1:27017/renewradar';
const DEFAULT_FRONTEND_ORIGIN = 'http://localhost:5173';
const VALID_NODE_ENVS = new Set(['development', 'test', 'production']);

export function getConfig(environment = process.env) {
  const rawPort = environment.PORT ?? '5000';
  if (!/^\d+$/.test(String(rawPort))) throw new Error('PORT must be an integer from 1 to 65535');
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535');
  }

  const nodeEnv = environment.NODE_ENV ?? 'development';
  if (!VALID_NODE_ENVS.has(nodeEnv)) throw new Error('NODE_ENV must be development, test, or production');

  const mongoUri = environment.MONGO_URI ?? DEFAULT_MONGO_URI;
  if (!/^mongodb(?:\+srv)?:\/\//i.test(mongoUri)) {
    throw new Error('MONGO_URI must be a MongoDB connection URI');
  }

  const frontendOrigin = environment.FRONTEND_ORIGIN ?? DEFAULT_FRONTEND_ORIGIN;
  let parsedOrigin;
  try {
    parsedOrigin = new URL(frontendOrigin);
  } catch {
    throw new Error('FRONTEND_ORIGIN must be a valid HTTP(S) origin');
  }
  if (!['http:', 'https:'].includes(parsedOrigin.protocol) || parsedOrigin.origin !== frontendOrigin) {
    throw new Error('FRONTEND_ORIGIN must be a valid HTTP(S) origin without a path');
  }

  const jwtSecret = environment.JWT_SECRET;
  if (!jwtSecret || jwtSecret.trim().length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters');
  }

  return { port, nodeEnv, mongoUri, frontendOrigin, jwtSecret };
}
