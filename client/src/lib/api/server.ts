import type { ApiErrorEnvelope, ApiSuccessEnvelope } from "../../types/api";
import { ApiError } from "./api-error";

const SERVER_BACKEND_BASE_URL = (
  process.env.BACKEND_API_URL ??
  process.env.NEXT_PUBLIC_BACKEND_URL ??
  "http://localhost:5000/api/v1"
).replace(/\/$/, "");

export interface ServerFetchOptions extends Omit<RequestInit, "body"> {
  token?: string | null;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
}

function buildServerUrl(
  path: string,
  query?: ServerFetchOptions["query"],
): string {
  const normalizedPath =
    path === "/" || path === ""
      ? ""
      : path.startsWith("/")
        ? path
        : `/${path}`;
  const base = `${SERVER_BACKEND_BASE_URL}${normalizedPath}`;

  if (!query) return base;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export async function serverApiFetch<T>(
  path: string,
  options: ServerFetchOptions = {},
): Promise<T> {
  const { token, body, query, headers, ...init } = options;
  const requestHeaders = new Headers(headers);

  if (body !== undefined) {
    requestHeaders.set("Content-Type", "application/json");
  }
  if (token) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(buildServerUrl(path, query), {
      ...init,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: init.cache ?? "no-store",
    });
  } catch {
    throw new ApiError(
      "Backend API is unreachable from server.",
      "NO_RESPONSE",
      502,
    );
  }

  let parsed: ApiSuccessEnvelope<T> | ApiErrorEnvelope | null = null;
  try {
    parsed = (await response.json()) as ApiSuccessEnvelope<T> | ApiErrorEnvelope;
  } catch {
    throw new ApiError(
      `Invalid response from backend (${response.status})`,
      response.status >= 500 ? "NO_RESPONSE" : "HTTP_ERROR",
      response.status,
    );
  }

  if (!response.ok || !parsed.success) {
    const errPayload = parsed as ApiErrorEnvelope;
    const rawMsg = errPayload?.message;
    const message = Array.isArray(rawMsg)
      ? rawMsg.join(", ")
      : rawMsg || errPayload?.error || `Request failed (${response.status})`;

    throw new ApiError(message, "HTTP_ERROR", response.status);
  }

  return parsed.data;
}
