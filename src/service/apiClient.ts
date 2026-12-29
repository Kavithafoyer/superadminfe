import { refreshAccessToken } from './tokenRefresh';

import { getTenantName, normalizeApiUrl } from './tenant';
export { getTenantName, normalizeApiUrl } from './tenant';

// Base API URL (lazy-safe at module load; actual requests strictly require NEXT_PUBLIC_API_URL)
export const BASE_URL = normalizeApiUrl(undefined, true);
export const SHOW_ALL_MENUS = true;

/**
 * Generic Fetcher function designed for REST queries following:
 * [main backend url] / [tenant] / [backend path] / [endpoint]
 * e.g. /crmfarmsa/superadmin/SubscriptionInsightsAPI/
 */
export async function fetchFromApi<T = any>(endpoint: string, options?: RequestInit): Promise<T> {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('token') || localStorage.getItem('accesstoken') || localStorage.getItem('access_token')
      : null;
  const tenant = getTenantName();

  const headers = new Headers(options?.headers);
  if (options?.body && !headers.has('Content-Type') && !(typeof FormData !== 'undefined' && options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const noAuth = headers.get('X-No-Auth') === 'true';
  headers.delete('X-No-Auth');

  if (!noAuth && token && token !== 'null' && token !== 'undefined') {
    if (!headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const dbName =
    headers.get('db') ||
    headers.get('Db') ||
    (typeof window !== 'undefined' && localStorage.getItem('DBName')) ||
    'crmuseradmin1';
  headers.delete('Db');
  headers.set('db', dbName);
  headers.set('Accept', 'application/json');

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  const primaryHost = normalizeApiUrl();

  const makeRequest = async (host: string) => {
    const url = `${host}/${tenant}/${cleanEndpoint}`;
    if (options?.signal) {
      return fetch(url, {
        credentials: 'omit',
        ...options,
        headers,
      });
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      return await fetch(url, {
        credentials: 'omit',
        ...options,
        headers,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  let res: Response;
  try {
    res = await makeRequest(primaryHost);
  } catch (err: any) {
    throw err;
  }

  if (!res.ok) {
    if (res.status === 401 && !cleanEndpoint.includes('token/refresh') && typeof window !== 'undefined') {
      console.warn(`[apiClient] 401 Unauthorized for ${cleanEndpoint}. Attempting token refresh...`);
      const newToken = await refreshAccessToken();
      if (newToken) {
        headers.set('Authorization', `Bearer ${newToken}`);
        try {
          res = await makeRequest(primaryHost);
          if (res.ok) {
            const text = await res.text();
            try {
              return JSON.parse(text);
            } catch {
              return text as unknown as T;
            }
          }
        } catch (retryErr) {
          console.error('[apiClient] Error during retried request after token refresh:', retryErr);
        }
      }
    }

    let errorDetail = '';
    try {
      const errData = await res.clone().json();
      errorDetail = errData.detail || errData.message || errData.error || JSON.stringify(errData);
    } catch {
      try {
        errorDetail = await res.clone().text();
      } catch { }
    }

    throw new Error(`API error (${res.status}): ${errorDetail || res.statusText}`);
  }

  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return text as unknown as T;
  }
}

export interface LoginResponse {
  access_token?: string;
  refresh_token?: string;
  session_id?: string;
  token?: string;
  user?: any;
  detail?: string;
  message?: string;
  otp_required?: boolean;
  challenge_id?: string;
  email?: string;
  max_concurrent_sessions?: number;
  security_policy?: {
    idle_timeout_minutes?: number;
    max_concurrent_sessions?: number;
    remember_me?: boolean;
    enforce_https?: boolean;
  };
}

/**
 * SuperAdmin Login API service
 * Calls: [main backend url] / [tenant] / useradmin/login/
 */
export async function loginSuperAdminApi(
  username: string,
  password: string,
  otp?: string,
  challengeId?: string
): Promise<LoginResponse> {
  const tenant = getTenantName();
  const primaryHost = normalizeApiUrl();

  const payload = JSON.stringify({
    username,
    password,
    ...(otp && challengeId ? { otp, challenge_id: challengeId } : {}),
  });
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'db': tenant,
  };

  const tryLogin = async (host: string) => {
    const url = `${host}/${tenant}/useradmin/login/`;
    return fetch(url, {
      method: 'POST',
      headers,
      body: payload,
    });
  };

  const res = await tryLogin(primaryHost);

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errorMsg = data.detail || data.message || data.error || `Login failed (${res.status})`;
    throw new Error(errorMsg);
  }

  return data;
}

export async function getPublicSecurityFlagsApi(): Promise<{
  enforce_https: boolean;
  remember_me: boolean;
  device_tracking: boolean;
  login_notifications: boolean;
}> {
  try {
    const tenant = getTenantName();
    const host = normalizeApiUrl();
    const res = await fetch(`${host}/${tenant}/useradmin/security-flags/`, {
      headers: { Accept: 'application/json', db: tenant },
    });
    if (!res.ok) {
      return { enforce_https: true, remember_me: true, device_tracking: true, login_notifications: true };
    }
    return await res.json();
  } catch {
    return { enforce_https: true, remember_me: true, device_tracking: true, login_notifications: true };
  }
}

export async function checkSessionStatusApi(sessionId: string): Promise<{ is_logged_in: boolean }> {
  if (typeof window === 'undefined' || !sessionId) return { is_logged_in: true };
  try {
    const token =
      localStorage.getItem('token') ||
      localStorage.getItem('accesstoken') ||
      localStorage.getItem('access_token') ||
      '';
    if (!token || token.startsWith('mock_')) return { is_logged_in: true };
    const tenant = getTenantName();
    const host = normalizeApiUrl();
    const res = await fetch(
      `${host}/${tenant}/useradmin/session-status/?session_id=${encodeURIComponent(sessionId)}`,
      {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          'Session-Id': sessionId,
          db: tenant,
        },
      }
    );
    if (!res.ok) return { is_logged_in: true };
    return await res.json();
  } catch {
    return { is_logged_in: true };
  }
}

export async function logoutSuperAdminApi(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const token =
      localStorage.getItem('token') ||
      localStorage.getItem('accesstoken') ||
      localStorage.getItem('access_token') ||
      '';
    const refresh =
      localStorage.getItem('refreshToken') ||
      localStorage.getItem('refreshtoken') ||
      localStorage.getItem('refresh_token') ||
      '';
    const sessionId = localStorage.getItem('session_id') || '';
    if (!token || !refresh || !sessionId) return;

    const tenant = getTenantName();
    const host = normalizeApiUrl();
    await fetch(`${host}/${tenant}/useradmin/logout/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'Session-Id': sessionId,
        db: tenant,
      },
      body: JSON.stringify({ refresh }),
    });
  } catch {
    // Ignore logout network errors so local logout always completes
  }
}

/**
 * SuperAdmin User Details lookup
 * Calls: [main backend url] / [tenant] / useradmin/UserCRUD_GET/?username=[username]
 */
export async function getUserDetailsApi(username: string, token: string): Promise<any> {
  const tenant = getTenantName();
  const primaryHost = normalizeApiUrl();

  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Authorization': `Bearer ${token}`,
    'db': tenant,
  };

  const tryGet = async (host: string) => {
    const url = `${host}/${tenant}/useradmin/UserCRUD_GET/?username=${encodeURIComponent(username)}`;
    return fetch(url, { method: 'GET', headers });
  };

  try {
    const res = await tryGet(primaryHost);
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('[getUserDetailsApi] User details lookup failed, continuing with auth payload:', e);
  }
  return null;
}
