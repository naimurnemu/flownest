"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/api-error";
import {
  clearSession,
  getAccessToken,
  setAccessToken,
  setStoredSessionUser,
} from "@/lib/auth/session";
import { QUERY_KEYS } from "@/lib/constants/query-keys";
import { APP_ROUTES } from "@/lib/constants/routes";
import { disconnectNotificationsSocket } from "@/lib/socket/socket-client";
import { authApi } from "../api/auth.api";
import type {
  ForgotPasswordPayload,
  LoginCredentials,
  RegisterPayload,
  ResetPasswordPayload,
} from "../types/auth.types";

export function useCurrentUser(enabled = true) {
  const hasToken = typeof window !== "undefined" && Boolean(getAccessToken());

  const query = useQuery({
    queryKey: QUERY_KEYS.auth.me(),
    queryFn: () => authApi.getMe(),
    enabled: enabled && hasToken,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.statusCode === 401) {
        return false;
      }
      return failureCount < 1;
    },
  });

  useEffect(() => {
    if (query.data) {
      setStoredSessionUser(query.data);
    }
  }, [query.data]);

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.statusCode === 401) {
      clearSession();
    }
  }, [query.error]);

  return query;
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginCredentials) => authApi.login(payload),
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.auth.all });
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RegisterPayload) => authApi.register(payload),
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.auth.all });
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (payload: ForgotPasswordPayload) =>
      authApi.forgotPassword(payload),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (payload: ResetPasswordPayload) =>
      authApi.resetPassword(payload),
  });
}

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useCallback(() => {
    clearSession();
    disconnectNotificationsSocket();
    queryClient.clear();
    router.replace(APP_ROUTES.login);
  }, [queryClient, router]);
}
