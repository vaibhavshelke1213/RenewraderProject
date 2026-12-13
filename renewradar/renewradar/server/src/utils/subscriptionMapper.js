import { SubscriptionInputError, validateSubscriptionFields } from './subscriptionValidator.js';

export function mapSubscriptionInput(input, options) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new SubscriptionInputError('Request body must be an object');
  }

  const fields = Object.create(null);
  for (const key of Object.keys(input)) fields[key] = input[key];
  return validateSubscriptionFields(fields, options);
}
