const DEFAULT_TIMEOUT_MS = 10_000;
const configuredTimeout = Number(import.meta.env.VITE_API_TIMEOUT_MS);
const REQUEST_TIMEOUT_MS =
  Number.isFinite(configuredTimeout) && configuredTimeout > 0 ? configuredTimeout : DEFAULT_TIMEOUT_MS;
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
let mockApiEnabled = false;

export function isMockApiEnabled() {
  return mockApiEnabled;
}

const MOCK_SUBSCRIPTION_KEY = 'renewradar.mock.subscriptions';

function getMockSubscriptions() {
  try {
    const stored = JSON.parse(localStorage.getItem(MOCK_SUBSCRIPTION_KEY) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function saveMockSubscriptions(items) {
  localStorage.setItem(MOCK_SUBSCRIPTION_KEY, JSON.stringify(items));
}

function toMockResult(items) {
  const total = items.reduce(
    (sum, item) => sum + (item.cycle === 'yearly' ? Number(item.amount) / 12 : Number(item.amount)),
    0,
  );
  return {
    items: [...items].sort((left, right) =>
      String(left.nextRenewal).localeCompare(String(right.nextRenewal)),
    ),
    monthlyTotal: Math.round(total * 100) / 100,
  };
}

function mockAuth(resource, body) {
  const action = resource.endsWith('/register') ? 'register' : 'login';
  if (action === 'register' && (!body?.name || !body?.email || !body?.password)) {
    throw new ApiError('Name, email and password are required.', { status: 400, code: 'VALIDATION_ERROR' });
  }
  if (!body?.email || !body?.password) {
    throw new ApiError('Email and password are required.', { status: 400, code: 'VALIDATION_ERROR' });
  }
  const name = action === 'register' ? body.name : body.email.split('@')[0];
  return {
    token: 'renewradar-mock-token',
    user: {
      id: 'mock-user',
      name,
      email: body.email,
    },
  };
}

async function mockApi(path = '', method = 'GET', body) {
  const items = getMockSubscriptions();
  if (method === 'GET') return toMockResult(items);
  if (method === 'POST') {
    const item = { ...body, _id: `mock-${Date.now()}`, amount: Number(body.amount) };
    const next = [...items, item];
    saveMockSubscriptions(next);
    return item;
  }
  if (method === 'PUT') {
    const id = path.slice(1);
    const next = items.map((item) =>
      item._id === id ? { ...item, ...body, amount: Number(body.amount) } : item,
    );
    saveMockSubscriptions(next);
    return next.find((item) => item._id === id);
  }
  if (method === 'DELETE') {
    const id = path.slice(1);
    saveMockSubscriptions(items.filter((item) => item._id !== id));
    return null;
  }
  throw new ApiError('Unsupported mock request.', { status: 400 });
}

const STATUS_MESSAGES = {
  400: 'The request contains invalid data.',
  401: 'Authentication is required.',
  403: 'You do not have permission to do that.',
  404: 'The requested resource was not found.',
  409: 'The request conflicts with existing data.',
  429: 'Too many requests. Please try again later.',
  500: 'The server encountered an error.',
};

export class ApiError extends Error {
  constructor(message, { status = null, code = null, details = null, kind = 'http', cause } = {}) {
    super(message, { cause });
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.kind = kind;
  }
}

function isJsonContentType(contentType = '') {
  return contentType.includes('application/json') || contentType.includes('+json');
}

async function readResponse(res) {
  if (res.status === 204) return null;
  const text = await res.text();
  if (!text) return null;

  if (isJsonContentType(res.headers.get('content-type') || '')) {
    try {
      return JSON.parse(text);
    } catch (cause) {
      if (res.ok) {
        throw new ApiError('The server returned an invalid response.', {
          status: res.status,
          code: 'INVALID_RESPONSE',
          kind: 'invalid-response',
          cause,
        });
      }
    }
  }
  return text;
}

function errorFromResponse(res, data) {
  const message =
    (typeof data === 'object' && data && (data.error || data.message)) ||
    (typeof data === 'string' && data.trim()) ||
    STATUS_MESSAGES[res.status] ||
    `Request failed with status ${res.status}.`;
  return new ApiError(message, {
    status: res.status,
    code: typeof data === 'object' && data ? data.code || null : null,
    details: typeof data === 'object' && data ? data.errors || data.details || null : null,
  });
}

export async function request(
  resource,
  method = 'GET',
  body,
  { signal, token, timeoutMs = REQUEST_TIMEOUT_MS } = {},
) {
  const controller = new AbortController();
  const abortFromCaller = () => controller.abort(signal.reason);
  if (signal?.aborted) abortFromCaller();
  else signal?.addEventListener('abort', abortFromCaller, { once: true });

  const timeout = setTimeout(() => {
    controller.abort(new DOMException('The request timed out.', 'TimeoutError'));
  }, timeoutMs);

  try {
    const res = await fetch(`${API_BASE_URL}${resource}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await readResponse(res);
    if (!res.ok) throw errorFromResponse(res, data);
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) {
      const timedOut = controller.signal.reason?.name === 'TimeoutError';
      throw new ApiError(
        timedOut ? 'The request timed out. Please try again.' : 'The request was cancelled.',
        { code: timedOut ? 'TIMEOUT' : 'ABORTED', kind: timedOut ? 'timeout' : 'aborted', cause: error },
      );
    }
    if (resource.startsWith('/auth/')) {
      mockApiEnabled = true;
      return mockAuth(resource, body);
    }
    throw new ApiError('Cannot reach the server. Check your connection and try again.', {
      code: 'NETWORK_ERROR',
      kind: 'network',
      cause: error,
    });
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abortFromCaller);
  }
}

export function api(path = '', method = 'GET', body, options = {}) {
  return request(`/subscriptions${path}`, method, body, options).catch((error) => {
    if (error.kind === 'network') {
      mockApiEnabled = true;
      return mockApi(path, method, body);
    }
    throw error;
  });
}
