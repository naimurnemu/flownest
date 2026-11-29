import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import type { ApiSuccessEnvelope, AuthTokenPayload } from "../../types/api";
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  isTokenExpiringSoon,
  setSessionTokens,
} from "../auth/session";
import { normalizeApiError } from "./api-error";
import { API_ENDPOINTS } from "./endpoints";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api/v1";

const PUBLIC_AUTH_PATHS = new Set<string>([
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.auth.register,
  API_ENDPOINTS.auth.refresh,
  API_ENDPOINTS.auth.logout,
  API_ENDPOINTS.auth.forgotPassword,
  API_ENDPOINTS.auth.resetPassword,
]);

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

function isPublicAuthUrl(url?: string): boolean {
  if (!url) return false;
  for (const path of PUBLIC_AUTH_PATHS) {
    if (url === path || url.endsWith(path)) {
      return true;
    }
  }
  return false;
}

function unwrapEnvelope<T>(payload: ApiSuccessEnvelope<T> | T): T {
  if (
    payload &&
    typeof payload === "object" &&
    "success" in payload &&
    "data" in payload
  ) {
    return (payload as ApiSuccessEnvelope<T>).data;
  }
  return payload as T;
}

/** Dedicated bare client for `/auth/refresh` so refresh requests never recurse into interceptors. */
const refreshHttpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let inFlightRefreshPromise: Promise<string | null> | null = null;

/**
 * Single-flight refresh coordinator:
 * Coalesces proactive background refreshes, pre-request checks, and concurrent 401 retries
 * into one `/auth/refresh` call.
 */
export async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise;
  }

  inFlightRefreshPromise = (async () => {
    const storedRefreshToken = getRefreshToken();

    try {
      const res = await refreshHttpClient.post<
        ApiSuccessEnvelope<AuthTokenPayload> | AuthTokenPayload
      >(
        API_ENDPOINTS.auth.refresh,
        storedRefreshToken ? { refreshToken: storedRefreshToken } : {},
      );

      const tokens = unwrapEnvelope(res.data);
      if (!tokens?.accessToken) {
        clearSession();
        return null;
      }

      setSessionTokens(tokens);
      return tokens.accessToken;
    } catch (err) {
      const axiosErr = err as AxiosError;
      const status = axiosErr.response?.status;
      // Clear session only when the server explicitly rejects the refresh token (401/403).
      // Transient network disconnects preserve tokens so the next retry can recover.
      if (status === 401 || status === 403) {
        clearSession();
      }
      return null;
    } finally {
      inFlightRefreshPromise = null;
    }
  })();

  return inFlightRefreshPromise;
}

export const axiosInstance: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(async (config) => {
  if (isPublicAuthUrl(config.url)) {
    return config;
  }

  let token = getAccessToken();
  const hasRefresh = Boolean(getRefreshToken());

  // Proactively refresh before sending if the token is missing or within 60s of expiry
  if ((!token && hasRefresh) || (token && isTokenExpiringSoon(60_000, token))) {
    const refreshed = await refreshAccessTokenSingleFlight();
    if (refreshed) {
      token = refreshed;
    }
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isPublicAuthUrl(originalRequest.url)
    ) {
      originalRequest._retry = true;
      const refreshedToken = await refreshAccessTokenSingleFlight();

      if (refreshedToken) {
        originalRequest.headers.Authorization = `Bearer ${refreshedToken}`;
        return axiosInstance(originalRequest);
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);

export const apiClient = {
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const res = await axiosInstance.get<ApiSuccessEnvelope<T> | T>(url, config);
    return unwrapEnvelope(res.data);
  },

  async post<T, B = unknown>(
    url: string,
    body?: B,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const res = await axiosInstance.post<ApiSuccessEnvelope<T> | T>(
      url,
      body,
      config,
    );
    return unwrapEnvelope(res.data);
  },

  async patch<T, B = unknown>(
    url: string,
    body?: B,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const res = await axiosInstance.patch<ApiSuccessEnvelope<T> | T>(
      url,
      body,
      config,
    );
    return unwrapEnvelope(res.data);
  },

  async put<T, B = unknown>(
    url: string,
    body?: B,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const res = await axiosInstance.put<ApiSuccessEnvelope<T> | T>(
      url,
      body,
      config,
    );
    return unwrapEnvelope(res.data);
  },

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const res = await axiosInstance.delete<ApiSuccessEnvelope<T> | T>(
      url,
      config,
    );
    return unwrapEnvelope(res.data);
  },
};
