// Thin fetch wrapper: JWT in sessionStorage, one refresh attempt on 401, typed errors.

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';
const API = `${BASE}/api/v1`;
const ACCESS = 'st.access';
const REFRESH = 'st.refresh';

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, body: unknown) {
    super(`API ${status}`);
    this.status = status;
    this.body = body;
  }
  /** The machine-readable `code` the backend returns for business-rule errors. */
  get code(): string | undefined {
    const b = this.body as Record<string, unknown> | null;
    const c = b && typeof b === 'object' ? b.code : undefined;
    if (typeof c === 'string') return c;
    if (Array.isArray(c) && typeof c[0] === 'string') return c[0];
    return undefined;
  }
}

/** Network failure (server down, offline). Distinct from an HTTP error. */
export class NetworkError extends Error {}

let onAuthLost: (() => void) | null = null;
export function setOnAuthLost(fn: (() => void) | null) {
  onAuthLost = fn;
}

function store(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export const tokens = {
  get access() {
    return store()?.getItem(ACCESS) ?? null;
  },
  get refresh() {
    return store()?.getItem(REFRESH) ?? null;
  },
  set(access: string, refresh?: string) {
    store()?.setItem(ACCESS, access);
    if (refresh) store()?.setItem(REFRESH, refresh);
  },
  clear() {
    store()?.removeItem(ACCESS);
    store()?.removeItem(REFRESH);
  },
};

async function parseBody(res: Response): Promise<unknown> {
  const type = res.headers.get('content-type') ?? '';
  if (res.status === 204) return null;
  if (type.includes('application/json')) return res.json().catch(() => null);
  return res.text().catch(() => null);
}

// Concurrent 401s share one refresh request.
let refreshing: Promise<boolean> | null = null;
async function refreshAccess(): Promise<boolean> {
  const refresh = tokens.refresh;
  if (!refresh) return false;
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${API}/auth/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { access: string; refresh?: string };
      // ROTATE_REFRESH_TOKENS is on: keep the new refresh token.
      tokens.set(data.access, data.refresh);
      return true;
    } catch {
      return false;
    } finally {
      setTimeout(() => (refreshing = null), 0);
    }
  })();
  return refreshing;
}

async function rawFetch(path: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const headers = new Headers(init.headers);
  const access = tokens.access;
  if (access) headers.set('Authorization', `Bearer ${access}`);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  headers.set('Accept-Language', document.documentElement.lang || 'fr');
  let res: Response;
  try {
    // Never a cached answer: a proxy in front of the server once kept GET answers for minutes,
    // so a list reloaded after a decision still showed it (field test, 10 Nov).
    res = await fetch(`${API}${path}`, { cache: 'no-store', ...init, headers });
  } catch {
    throw new NetworkError('network');
  }
  if (res.status === 401 && retry && tokens.refresh) {
    if (await refreshAccess()) return rawFetch(path, init, false);
  }
  if (res.status === 401 && access) {
    tokens.clear();
    onAuthLost?.();
  }
  return res;
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await rawFetch(path, init);
  const body = await parseBody(res);
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'POST', body: data === undefined ? undefined : JSON.stringify(data) }),
  put: <T>(path: string, data: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(data) }),
};

/** Fetch a binary resource with the Authorization header (photos are never public). */
export async function fetchBlob(path: string): Promise<Blob> {
  // Photos never change: the browser may keep them (the server marks them private).
  const res = await rawFetch(path, { cache: 'default' });
  if (!res.ok) throw new ApiError(res.status, null);
  return res.blob();
}

/** Download an authenticated file (CSV exports) and hand it to the browser. */
export async function downloadFile(path: string, fallbackName: string): Promise<void> {
  const res = await rawFetch(path);
  if (!res.ok) throw new ApiError(res.status, await parseBody(res));
  const blob = await res.blob();
  const disposition = res.headers.get('content-disposition') ?? '';
  const match = /filename="?([^";]+)"?/.exec(disposition);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = match?.[1] ?? fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function login(username: string, password: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${API}/auth/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
  } catch {
    throw new NetworkError('network');
  }
  if (!res.ok) throw new ApiError(res.status, await parseBody(res));
  const data = (await res.json()) as { access: string; refresh: string };
  tokens.set(data.access, data.refresh);
}

export async function logout(): Promise<void> {
  const refresh = tokens.refresh;
  try {
    if (refresh) await api.post('/auth/logout/', { refresh });
  } catch {
    /* the token is dropped locally either way */
  } finally {
    tokens.clear();
  }
}
