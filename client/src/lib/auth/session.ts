import type { AuthTokenPayload, SessionUser } from "../../types/api";

export const ACCESS_TOKEN_STORAGE_KEY = "flownest_access_token";
export const REFRESH_TOKEN_STORAGE_KEY = "flownest_refresh_token";
export const SESSION_USER_STORAGE_KEY = "flownest_session_user";

/** Refresh proactively 2 minutes before the 15-minute access token expires. */
export const PROACTIVE_REFRESH_BUFFER_MS = 2 * 60 * 1000;

type SessionListener = (accessToken: string | null) => void;
const sessionListeners = new Set<SessionListener>();
let storageListenerBound = false;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function notifySessionListeners(token: string | null): void {
  for (const listener of sessionListeners) {
    listener(token);
  }
}

function ensureCrossTabStorageListener(): void {
  if (!isBrowser() || storageListenerBound) return;
  storageListenerBound = true;

  window.addEventListener("storage", (event) => {
    if (event.key === ACCESS_TOKEN_STORAGE_KEY) {
      notifySessionListeners(event.newValue);
    }
  });
}

export function subscribeToSessionChanges(
  listener: SessionListener,
): () => void {
  ensureCrossTabStorageListener();
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

export function getAccessToken(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
}

export function setAccessToken(token: string): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
  notifySessionListeners(token);
}

export function clearAccessToken(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
}

export function getRefreshToken(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
}

export function setRefreshToken(token: string): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
}

export function clearRefreshToken(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
}

export function setSessionTokens(
  tokens: Pick<AuthTokenPayload, "accessToken" | "refreshToken">,
): void {
  if (!isBrowser()) return;
  if (tokens.refreshToken) {
    window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, tokens.refreshToken);
  }
  window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, tokens.accessToken);
  notifySessionListeners(tokens.accessToken);
}

export function hasRecoverableSession(): boolean {
  return Boolean(getAccessToken() || getRefreshToken());
}

/** Decodes the `exp` claim (in milliseconds) from a JWT without external deps. */
export function getTokenExpirationMs(token?: string | null): number | null {
  if (!token) return null;
  const segments = token.split(".");
  if (segments.length !== 3) return null;

  try {
    const base64 = segments[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const json = atob(padded);
    const payload = JSON.parse(json) as { exp?: number; iat?: number };
    if (typeof payload.exp !== "number") return null;
    return payload.exp * 1000;
  } catch {
    return null;
  }
}

/** Computes the exact delay (in ms) until proactive refresh should run before expiry. */
export function getNextProactiveRefreshDelayMs(
  token?: string | null,
  bufferMs = PROACTIVE_REFRESH_BUFFER_MS,
): number | null {
  const resolved = token ?? getAccessToken();
  if (!resolved) return null;

  const expMs = getTokenExpirationMs(resolved);
  if (!expMs) return null;

  const remainingMs = expMs - Date.now();
  if (remainingMs <= bufferMs) {
    return 0;
  }

  return remainingMs - bufferMs;
}

export function isTokenExpiringSoon(
  bufferMs = 60_000,
  token?: string | null,
): boolean {
  const resolved = token ?? getAccessToken();
  if (!resolved) return true;

  const expMs = getTokenExpirationMs(resolved);
  if (!expMs) return false;

  return expMs - Date.now() <= bufferMs;
}

export function getStoredSessionUser(): SessionUser | null {
  if (!isBrowser()) return null;
  const raw = window.localStorage.getItem(SESSION_USER_STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function setStoredSessionUser(user: SessionUser | null): void {
  if (!isBrowser()) return;
  if (!user) {
    window.localStorage.removeItem(SESSION_USER_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(SESSION_USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  clearAccessToken();
  clearRefreshToken();
  setStoredSessionUser(null);
  notifySessionListeners(null);
}
