"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants/query-keys";
import { permissionsApi, rolesApi, usersApi } from "../api/users.api";
import type {
  AssignUserRolePayload,
  CreateRolePayload,
  CreateUserByAdminPayload,
  UpdateRolePayload,
  UpdateRolePermissionsPayload,
  UpdateUserStatusPayload,
} from "../types/users.types";

export function useUsers(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.users.list(),
    queryFn: () => usersApi.list(),
    enabled,
  });
}

export function useUser(userId: number | null) {
  return useQuery({
    queryKey: QUERY_KEYS.users.detail(userId ?? 0),
    queryFn: () => usersApi.getById(userId ?? 0),
    enabled: userId !== null && userId > 0,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateUserByAdminPayload) => usersApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.all });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.roles.all });
    },
  });
}

export function useSendUserPasswordReset() {
  return useMutation({
    mutationFn: (userId: number) => usersApi.sendPasswordReset(userId),
  });
}

export function useAssignUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: number;
      payload: AssignUserRolePayload;
    }) => usersApi.assignRole(userId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.all });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.users.detail(variables.userId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.roles.all });
    },
  });
}

export function useUpdateUserStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: number;
      payload: UpdateUserStatusPayload;
    }) => usersApi.updateStatus(userId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.all });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.users.detail(variables.userId),
      });
    },
  });
}

export function useRemoveUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: number) => usersApi.remove(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.all });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.roles.all });
    },
  });
}

export function useRoles(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.roles.list(),
    queryFn: () => rolesApi.list(),
    enabled,
  });
}

export function useRole(roleId: number | null) {
  return useQuery({
    queryKey: QUERY_KEYS.roles.detail(roleId ?? 0),
    queryFn: () => rolesApi.getById(roleId ?? 0),
    enabled: roleId !== null && roleId > 0,
  });
}

export function useCreateRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateRolePayload) => rolesApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.roles.all });
    },
  });
}

export function useUpdateRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      roleId,
      payload,
    }: {
      roleId: number;
      payload: UpdateRolePayload;
    }) => rolesApi.update(roleId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.roles.all });
    },
  });
}

export function useUpdateRolePermissions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      roleId,
      payload,
    }: {
      roleId: number;
      payload: UpdateRolePermissionsPayload;
    }) => rolesApi.updatePermissions(roleId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.roles.all });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.permissions.all });
    },
  });
}

export function useDeleteRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (roleId: number) => rolesApi.remove(roleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.roles.all });
    },
  });
}

export function useSystemPermissions(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.permissions.list(),
    queryFn: () => permissionsApi.list(),
    enabled,
  });
}
