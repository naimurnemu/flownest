import type { SessionUser } from "../../types/api";

export const ACCESS_TOKEN_STORAGE_KEY = "flownest_access_token";
export const SESSION_USER_STORAGE_KEY = "flownest_session_user";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function getAccessToken(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
}

export function setAccessToken(token: string): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
}

export function clearAccessToken(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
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
  setStoredSessionUser(null);
}
