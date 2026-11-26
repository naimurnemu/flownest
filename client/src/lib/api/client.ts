import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";
import type { ApiSuccessEnvelope } from "../../types/api";
import { getAccessToken } from "../auth/session";
import { normalizeApiError } from "./api-error";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";

export const axiosInstance: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error)),
);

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
