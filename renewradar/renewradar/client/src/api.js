const DEFAULT_TIMEOUT_MS = 10_000;
const configuredTimeout = Number(import.meta.env.VITE_API_TIMEOUT_MS);
const REQUEST_TIMEOUT_MS =
  Number.isFinite(configuredTimeout) && configuredTimeout > 0 ? configuredTimeout : DEFAULT_TIMEOUT_MS;
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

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
  return request(`/subscriptions${path}`, method, body, options);
}
