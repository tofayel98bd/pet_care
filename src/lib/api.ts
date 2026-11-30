export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

let accessToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export interface ApiUser {
  id: number;
  username: string;
  role: 'ADMIN' | 'DOCTOR' | 'RESCUE' | 'EMPLOYEE' | 'CUSTOMER';
  fullName: string;
  specialty?: string;
  phone?: string;
  email?: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  user: ApiUser;
}

export async function refreshSession(): Promise<AuthResponse | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/auth/session`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
    if (!res.ok) {
      accessToken = null;
      return null;
    }
    const data = (await res.json()) as Partial<AuthResponse> & { authenticated?: boolean };
    if (!data.authenticated || !data.accessToken || !data.user) {
      accessToken = null;
      return null;
    }
    accessToken = data.accessToken;
    return {
      accessToken: data.accessToken,
      expiresIn: data.expiresIn || 900,
      user: data.user,
    };
  } catch {
    return null;
  }
}

async function ensureRefreshedToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = refreshSession()
      .then((res) => res?.accessToken || null)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<T> {
  const { skipAuthRefresh, headers: customHeaders, ...rest } = options;

  const makeRequest = (token: string | null) => {
    const headers = new Headers(customHeaders);
    if (!headers.has('Content-Type') && rest.body && !(rest.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    headers.set('X-Requested-With', 'XMLHttpRequest');
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(`${API_BASE}${path}`, {
      ...rest,
      headers,
      credentials: 'include',
    });
  };

  let res = await makeRequest(accessToken);

  if (res.status === 401 && !skipAuthRefresh && !path.startsWith('/api/v1/auth/')) {
    const newToken = await ensureRefreshedToken();
    if (newToken) {
      res = await makeRequest(newToken);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const msg =
      typeof data === 'object' && data && ('error' in data || 'message' in data)
        ? String((data as Record<string, unknown>).error || (data as Record<string, unknown>).message)
        : `Request failed (${res.status})`;
    const code =
      typeof data === 'object' && data && 'code' in data
        ? String((data as Record<string, unknown>).code)
        : undefined;
    throw new ApiError(msg, res.status, code);
  }

  return data as T;
}
