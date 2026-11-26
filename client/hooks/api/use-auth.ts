"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiClientError, apiRequest } from "@/lib/api-client";
import { useAppDispatch } from "@/hooks/use-store";
import { logout, setCredentials, setUser } from "@/store/slices/auth-slice";
import { queryKeys } from "./query-keys";
import type {
  AuthTokenResponse,
  CurrentUserProfile,
  LoginPayload,
  RegisterPayload,
} from "@/types/api";

export function useMeQuery(enabled: boolean) {
  const dispatch = useAppDispatch();

  const query = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: () => apiRequest<CurrentUserProfile>("/auth/me"),
    enabled,
    retry: (failureCount, error) => {
      if (error instanceof ApiClientError && error.statusCode === 401) {
        return false;
      }
      return failureCount < 1;
    },
  });

  useEffect(() => {
    if (query.data) {
      dispatch(setUser(query.data));
    }
  }, [query.data, dispatch]);

  useEffect(() => {
    if (query.error instanceof ApiClientError && query.error.statusCode === 401) {
      dispatch(logout());
    }
  }, [query.error, dispatch]);

  return query;
}

export function useLoginMutation() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginPayload) =>
      apiRequest<AuthTokenResponse>("/auth/login", {
        method: "POST",
        body: payload,
      }),
    onSuccess: (data) => {
      dispatch(setCredentials({ token: data.accessToken }));
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}

export function useRegisterMutation() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RegisterPayload) =>
      apiRequest<AuthTokenResponse>("/auth/register", {
        method: "POST",
        body: payload,
      }),
    onSuccess: (data) => {
      dispatch(setCredentials({ token: data.accessToken }));
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}
