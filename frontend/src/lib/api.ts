const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

// Module-level in-memory access token (not in localStorage — XSS protection)
let _accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  _accessToken = token;
}

export function getAccessToken() {
  return _accessToken;
}

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

interface ApiOptions {
  method?: HttpMethod;
  body?: unknown;
  skipAuth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const { method = 'GET', body, skipAuth = false } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (!skipAuth && _accessToken) {
    headers['Authorization'] = `Bearer ${_accessToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: 'include', // send httpOnly refresh cookie
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Auto-refresh on any 401 when not a public route.
  // Covers both TOKEN_EXPIRED (stale token) and UNAUTHORIZED (no token after page reload).
  if (res.status === 401 && !skipAuth) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      // Retry original request with the new in-memory token
      return apiRequest<T>(path, options);
    }
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ error: { message: 'Network error', code: 'NETWORK_ERROR' } })) as Record<string, unknown>;
    const errObj = (errorData?.error ?? errorData) as Record<string, unknown>;
    throw new ApiError(
      (errObj?.message as string) ?? 'Request failed',
      res.status,
      errObj?.code as string | undefined,
    );
  }

  return res.json() as Promise<T>;
}

async function tryRefresh(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) return false;
    const data = await res.json() as { data?: { accessToken?: string } };
    if (data?.data?.accessToken) {
      _accessToken = data.data.accessToken;
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ── Typed API helpers ─────────────────────────────────────────────────────

export const authApi = {
  register: (body: { firstName: string; lastName: string; email: string; password: string }) =>
    apiRequest<{ data: { user: unknown; accessToken: string } }>('/auth/register', { method: 'POST', body, skipAuth: true }),

  login: (body: { email: string; password: string }) =>
    apiRequest<{ data: { user: unknown; accessToken: string } }>('/auth/login', { method: 'POST', body, skipAuth: true }),

  logout: () =>
    apiRequest<{ data: null }>('/auth/logout', { method: 'POST', skipAuth: true }),

  me: () =>
    apiRequest<{ data: { user: unknown } }>('/auth/me'),

  refresh: () =>
    apiRequest<{ data: { accessToken: string } }>('/auth/refresh', { method: 'POST', skipAuth: true }),
};
