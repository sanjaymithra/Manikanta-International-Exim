export type ApiErrorCode = 'CONFIG_ERROR' | 'TIMEOUT' | 'NETWORK_ERROR' | 'HTTP_ERROR' | 'INVALID_RESPONSE';

export class ApiClientError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;
  readonly userMessage: string;

  constructor(code: ApiErrorCode, userMessage: string, status?: number) {
    super(userMessage);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
    this.userMessage = userMessage;
  }
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  return typeof configured === 'string' ? configured.trim().replace(/\/+$/, '') : '';
}

type RequestOptions = {
  method?: 'GET' | 'POST';
  body?: unknown;
  timeoutMs?: number;
  retries?: number;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiClientError('CONFIG_ERROR', 'Backend API origin is not configured.');
  }

  const method = options.method ?? 'GET';
  const maxAttempts = method === 'GET' ? Math.max(1, (options.retries ?? 2) + 1) : 1;
  const timeoutMs = options.timeoutMs ?? 10000;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${cleanPath}`;

  let lastError: ApiClientError | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        credentials: 'omit',
        headers: {
          Accept: 'application/json',
          ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
        },
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      window.clearTimeout(timer);

      if (!response.ok) {
        const retryable = method === 'GET' && response.status >= 500 && attempt < maxAttempts;
        lastError = new ApiClientError(
          'HTTP_ERROR',
          response.status === 429
            ? 'Too many requests. Please wait a moment before trying again.'
            : 'The enquiry service could not process your request right now.',
          response.status,
        );
        if (retryable) {
          await new Promise((resolve) => window.setTimeout(resolve, 250 * attempt));
          continue;
        }
        throw lastError;
      }

      const data: unknown = await response.json().catch(() => {
        throw new ApiClientError('INVALID_RESPONSE', 'Received an unexpected response format.');
      });
      return data as T;
    } catch (error) {
      window.clearTimeout(timer);
      if (error instanceof ApiClientError) {
        throw error;
      }
      if (error instanceof DOMException && error.name === 'AbortError') {
        lastError = new ApiClientError('TIMEOUT', 'The request timed out. You can send via email or WhatsApp below.');
      } else {
        lastError = new ApiClientError('NETWORK_ERROR', 'Unable to reach the server. You can send via email or WhatsApp below.');
      }
      if (method === 'GET' && attempt < maxAttempts) {
        await new Promise((resolve) => window.setTimeout(resolve, 250 * attempt));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError ?? new ApiClientError('NETWORK_ERROR', 'Unable to complete the request.');
}
