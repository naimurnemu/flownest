"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import { queryKeys } from "./query-keys";
import type {
  CreateRolePayload,
  PermissionItem,
  RoleItem,
  UpdateRolePayload,
  UpdateRolePermissionsPayload,
} from "@/types/api";

export function useRolesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.roles.all,
    queryFn: () => apiRequest<RoleItem[]>("/roles"),
    enabled,
  });
}

export function useRoleQuery(roleId: number | null) {
  return useQuery({
    queryKey: queryKeys.roles.detail(roleId ?? 0),
    queryFn: () => apiRequest<RoleItem>(`/roles/${roleId}`),
    enabled: roleId !== null && roleId > 0,
  });
}

export function usePermissionsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.permissions.all,
    queryFn: () => apiRequest<PermissionItem[]>("/permissions"),
    enabled,
  });
}

export function useCreateRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateRolePayload) =>
      apiRequest<RoleItem>("/roles", {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
    },
  });
}

export function useUpdateRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ roleId, payload }: { roleId: number; payload: UpdateRolePayload }) =>
      apiRequest<RoleItem>(`/roles/${roleId}`, {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.detail(variables.roleId) });
    },
  });
}

export function useUpdateRolePermissionsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      roleId,
      payload,
    }: {
      roleId: number;
      payload: UpdateRolePermissionsPayload;
    }) =>
      apiRequest<RoleItem>(`/roles/${roleId}/permissions`, {
        method: "PUT",
        body: payload,
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.detail(variables.roleId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
    },
  });
}

export function useDeleteRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (roleId: number) =>
      apiRequest<{ message: string }>(`/roles/${roleId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
    },
  });
}
