"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import { queryKeys } from "./query-keys";
import type {
  AssignRolePayload,
  UpdateUserStatusPayload,
  UserSummary,
} from "@/types/api";

export function useUsersQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.users.all,
    queryFn: () => apiRequest<UserSummary[]>("/users"),
    enabled,
  });
}

export function useUserQuery(userId: number | null) {
  return useQuery({
    queryKey: queryKeys.users.detail(userId ?? 0),
    queryFn: () => apiRequest<UserSummary>(`/users/${userId}`),
    enabled: userId !== null && userId > 0,
  });
}

export function useAssignRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, payload }: { userId: number; payload: AssignRolePayload }) =>
      apiRequest<UserSummary>(`/users/${userId}/role`, {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
    },
  });
}

export function useUpdateUserStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, payload }: { userId: number; payload: UpdateUserStatusPayload }) =>
      apiRequest<UserSummary>(`/users/${userId}/status`, {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(variables.userId) });
    },
  });
}
