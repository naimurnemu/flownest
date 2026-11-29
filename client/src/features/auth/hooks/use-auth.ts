"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/api-error";
import { refreshAccessTokenSingleFlight } from "@/lib/api/client";
import {
  clearSession,
  getAccessToken,
  getNextProactiveRefreshDelayMs,
  getRefreshToken,
  hasRecoverableSession,
  PROACTIVE_REFRESH_BUFFER_MS,
  setSessionTokens,
  setStoredSessionUser,
  subscribeToSessionChanges,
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
  UpdateProfilePayload,
} from "../types/auth.types";

export function useCurrentUser(enabled = true) {
  const canAttempt = typeof window !== "undefined" && hasRecoverableSession();

  const query = useQuery({
    queryKey: QUERY_KEYS.auth.me(),
    queryFn: () => authApi.getMe(),
    enabled: enabled && canAttempt,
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

/**
 * Proactively refreshes the 15-minute access token 2 minutes before expiration
 * (and immediately upon tab wake / network recovery if nearing expiry).
 */
export function useProactiveTokenRefresh(enabled = true) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    let timerId: number | null = null;
    let disposed = false;

    const clearTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const scheduleNextRefresh = () => {
      clearTimer();
      if (disposed) return;

      const accessToken = getAccessToken();
      const refreshToken = getRefreshToken();

      if (!accessToken) {
        if (refreshToken) {
          void runRefresh();
        }
        return;
      }

      const delayMs = getNextProactiveRefreshDelayMs(
        accessToken,
        PROACTIVE_REFRESH_BUFFER_MS,
      );

      if (delayMs === null) return;

      timerId = window.setTimeout(() => {
        void runRefresh();
      }, delayMs);
    };

    const runRefresh = async () => {
      clearTimer();
      if (disposed) return;

      const nextToken = await refreshAccessTokenSingleFlight();
      if (disposed) return;

      if (!nextToken && !hasRecoverableSession()) {
        disconnectNotificationsSocket();
        router.replace(APP_ROUTES.login);
        return;
      }

      if (nextToken) {
        scheduleNextRefresh();
      } else {
        // Transient network error: retry in 30s without logging the user out
        timerId = window.setTimeout(() => {
          void runRefresh();
        }, 30_000);
      }
    };

    const handleWakeOrOnline = () => {
      const delayMs = getNextProactiveRefreshDelayMs(
        getAccessToken(),
        PROACTIVE_REFRESH_BUFFER_MS,
      );
      if (delayMs === 0 || (!getAccessToken() && getRefreshToken())) {
        void runRefresh();
      } else {
        scheduleNextRefresh();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        handleWakeOrOnline();
      }
    };

    scheduleNextRefresh();

    const unsubscribe = subscribeToSessionChanges((token) => {
      if (!token && !getRefreshToken()) {
        clearTimer();
        return;
      }
      scheduleNextRefresh();
    });

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleWakeOrOnline);
    window.addEventListener("online", handleWakeOrOnline);

    return () => {
      disposed = true;
      clearTimer();
      unsubscribe();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleWakeOrOnline);
      window.removeEventListener("online", handleWakeOrOnline);
    };
  }, [enabled, router]);
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginCredentials) => authApi.login(payload),
    onSuccess: (data) => {
      setSessionTokens(data);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.auth.all });
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RegisterPayload) => authApi.register(payload),
    onSuccess: (data) => {
      setSessionTokens(data);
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

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) =>
      authApi.updateProfile(payload),
    onSuccess: (updatedUser) => {
      setStoredSessionUser(updatedUser);
      queryClient.setQueryData(QUERY_KEYS.auth.me(), updatedUser);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.all });
    },
  });
}

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useCallback(() => {
    const refreshToken = getRefreshToken() ?? undefined;
    void authApi.logout({ refreshToken }).catch(() => {
      // Ignore network errors during logout cleanup
    });
    clearSession();
    disconnectNotificationsSocket();
    queryClient.clear();
    router.replace(APP_ROUTES.login);
  }, [queryClient, router]);
}
