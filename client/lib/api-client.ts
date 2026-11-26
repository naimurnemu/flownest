import type { ApiErrorPayload, ApiSuccessResponse } from "@/types/api";

export const TOKEN_STORAGE_KEY = "flownest_access_token";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";
const DEFAULT_TIMEOUT_MS = 12_000;

export type ApiErrorKind = "NO_RESPONSE" | "UNAUTHORIZED" | "HTTP_ERROR";

export class ApiClientError extends Error {
  readonly kind: ApiErrorKind;
  readonly statusCode: number | null;

  constructor(message: string, kind: ApiErrorKind, statusCode: number | null = null) {
    super(message);
    this.name = "ApiClientError";
    this.kind = kind;
    this.statusCode = statusCode;
  }
}

export function isNoResponseError(error: unknown): boolean {
  return error instanceof ApiClientError && error.kind === "NO_RESPONSE";
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  timeoutMs?: number;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const normalizedPath = path === "/" || path === ""
    ? ""
    : path.startsWith("/")
      ? path
      : `/${path}`;
  const base = `${API_BASE_URL.replace(/\/$/, "")}${normalizedPath}`;

  if (!query) return base;

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value));
    }
  }
  const qs = searchParams.toString();
  return qs ? `${base}?${qs}` : base;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, query, timeoutMs = DEFAULT_TIMEOUT_MS, headers, ...rest } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const token = getStoredToken();
  const requestHeaders = new Headers(headers);

  if (body !== undefined) {
    requestHeaders.set("Content-Type", "application/json");
  }
  if (token) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      ...rest,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    const isTimeout = err instanceof DOMException && err.name === "AbortError";
    throw new ApiClientError(
      isTimeout
        ? "Server did not respond in time. Please check if the backend is running."
        : "Unable to reach the server. Please check your connection or backend status.",
      "NO_RESPONSE",
      null,
    );
  } finally {
    clearTimeout(timeoutId);
  }

  // Next.js dev rewrite returns 502/504 or plain text when upstream NestJS server is offline
  if (response.status === 502 || response.status === 503 || response.status === 504) {
    throw new ApiClientError(
      "Backend server is unreachable (no response from upstream API).",
      "NO_RESPONSE",
      response.status,
    );
  }

  let parsed: ApiSuccessResponse<T> | ApiErrorPayload | null = null;
  try {
    parsed = (await response.json()) as ApiSuccessResponse<T> | ApiErrorPayload;
  } catch {
    if (!response.ok) {
      throw new ApiClientError(
        response.status >= 500
          ? "No valid response received from the backend server."
          : `Request failed with status ${response.status}`,
        response.status >= 500 ? "NO_RESPONSE" : "HTTP_ERROR",
        response.status,
      );
    }
    throw new ApiClientError("Invalid JSON response from server", "NO_RESPONSE", response.status);
  }

  if (!response.ok || !parsed.success) {
    const errPayload = parsed as ApiErrorPayload;
    const rawMsg = errPayload?.message;
    const message = Array.isArray(rawMsg)
      ? rawMsg.join(", ")
      : rawMsg || errPayload?.error || `Request failed (${response.status})`;

    throw new ApiClientError(
      message,
      response.status === 401 ? "UNAUTHORIZED" : "HTTP_ERROR",
      response.status,
    );
  }

  return parsed.data;
}
