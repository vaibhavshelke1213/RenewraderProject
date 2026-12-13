export class AuthInputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AuthInputError';
    this.statusCode = 400;
    this.code = 'VALIDATION_ERROR';
  }
}

function assertObject(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new AuthInputError('Request body must be an object');
  }
}

function rejectUnexpected(input, allowed) {
  const unexpected = Object.keys(input).find((key) => !allowed.includes(key));
  if (unexpected) throw new AuthInputError(`Unexpected field: ${unexpected}`);
}

export function validateRegistration(input) {
  assertObject(input);
  rejectUnexpected(input, ['name', 'email', 'password']);

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = input.password;
  if (!name || name.length > 60)
    throw new AuthInputError('Name is required and must be at most 60 characters');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new AuthInputError('A valid email address is required');
  }
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new AuthInputError('Password must be 8 or more characters and at most 72 UTF-8 bytes');
  }
  return { name, email, password };
}

export function validateLogin(input) {
  assertObject(input);
  rejectUnexpected(input, ['email', 'password']);

  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = input.password;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || !password) {
    throw new AuthInputError('Valid email and password are required');
  }
  return { email, password };
}

export function validateReminderTime(input) {
  assertObject(input);
  rejectUnexpected(input, ['reminderTime']);

  if (
    typeof input.reminderTime !== 'string' ||
    !/^(?:[01]\d|2[0-3]):(?:00|15|30|45)$/.test(input.reminderTime)
  ) {
    throw new AuthInputError('Reminder time must be a valid time in 15-minute intervals');
  }
  return input.reminderTime;
}
