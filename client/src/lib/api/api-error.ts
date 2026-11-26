import axios from "axios";
import type { ApiErrorEnvelope } from "../../types/api";

export type ApiErrorKind =
  | "NO_RESPONSE"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "HTTP_ERROR";

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly statusCode: number | null;
  readonly details?: string[];

  constructor(
    message: string,
    kind: ApiErrorKind = "HTTP_ERROR",
    statusCode: number | null = null,
    details?: string[],
  ) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.statusCode = statusCode;
    this.details = details;
  }
}

function resolveErrorKind(statusCode: number | null): ApiErrorKind {
  if (statusCode === null || statusCode === 502 || statusCode === 503 || statusCode === 504) {
    return "NO_RESPONSE";
  }
  if (statusCode === 401) return "UNAUTHORIZED";
  if (statusCode === 403) return "FORBIDDEN";
  if (statusCode === 404) return "NOT_FOUND";
  if (statusCode === 400 || statusCode === 422) return "VALIDATION";
  return "HTTP_ERROR";
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? null;
    const payload = error.response?.data as ApiErrorEnvelope | undefined;

    if (!error.response || error.code === "ECONNABORTED" || error.code === "ERR_NETWORK") {
      return new ApiError(
        "Unable to reach the server. Please verify the backend is running.",
        "NO_RESPONSE",
        status,
      );
    }

    const rawMessage = payload?.message;
    const details = Array.isArray(rawMessage) ? rawMessage : undefined;
    const message = Array.isArray(rawMessage)
      ? rawMessage.join(", ")
      : rawMessage || payload?.error || error.message || `Request failed (${status})`;

    return new ApiError(message, resolveErrorKind(status), status, details);
  }

  if (error instanceof Error) {
    return new ApiError(error.message, "HTTP_ERROR", null);
  }

  return new ApiError("An unexpected error occurred.", "HTTP_ERROR", null);
}

export function isNoResponseError(error: unknown): boolean {
  return normalizeApiError(error).kind === "NO_RESPONSE";
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong",
): string {
  const normalized = normalizeApiError(error);
  return normalized.message || fallback;
}
