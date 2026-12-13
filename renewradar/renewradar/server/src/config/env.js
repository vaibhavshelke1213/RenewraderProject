const DEFAULT_MONGO_URI = 'mongodb://127.0.0.1:27017/renewradar';
const DEFAULT_FRONTEND_ORIGIN = 'http://localhost:5173';
const DEFAULT_SMTP_HOST = 'smtp.gmail.com';
const DEFAULT_REMINDER_TIMEZONE = 'Asia/Kolkata';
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

  const smtpUser = environment.SMTP_USER?.trim();
  const smtpPassword = environment.SMTP_APP_PASSWORD?.replace(/\s/g, '');
  if (Boolean(smtpUser) !== Boolean(smtpPassword)) {
    throw new Error('SMTP_USER and SMTP_APP_PASSWORD must both be configured to enable email reminders');
  }
  let smtp = null;
  if (smtpUser && smtpPassword) {
    const smtpHost = environment.SMTP_HOST ?? DEFAULT_SMTP_HOST;
    const smtpPort = Number(environment.SMTP_PORT ?? '465');
    if (!smtpHost.trim() || !Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
      throw new Error('SMTP_HOST and a valid SMTP_PORT must be configured');
    }
    const smtpSecureValue = environment.SMTP_SECURE ?? 'true';
    if (!['true', 'false'].includes(smtpSecureValue)) {
      throw new Error('SMTP_SECURE must be true or false');
    }
    smtp = {
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecureValue === 'true',
      user: smtpUser,
      password: smtpPassword,
      from: environment.SMTP_FROM?.trim() || smtpUser,
    };
  }

  const reminderTimezone = environment.REMINDER_TIMEZONE ?? DEFAULT_REMINDER_TIMEZONE;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: reminderTimezone });
  } catch {
    throw new Error('REMINDER_TIMEZONE must be a valid IANA timezone');
  }

  return {
    port,
    nodeEnv,
    mongoUri,
    frontendOrigin,
    jwtSecret,
    smtp,
    reminderTimezone,
  };
}
