export const API_BASE =
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '';

const TOKEN_KEY = 'reserve_auth_token';
const USER_KEY = 'reserve_auth_user';
const AUTH_MODE_KEY = 'reserve_auth_mode';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getStoredAuthMode() {
  try {
    return localStorage.getItem(AUTH_MODE_KEY) || 'prototype';
  } catch {
    return 'prototype';
  }
}

export function saveAuthSession({ token, user, authMode = 'live_jwt' }) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
    localStorage.setItem(AUTH_MODE_KEY, authMode);
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(AUTH_MODE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function buildAuthHeaders(extra = {}) {
  const token = getStoredToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function apiFetch(path, options = {}) {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || 3800;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers = buildAuthHeaders(options.headers || {});
    if (options.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}
