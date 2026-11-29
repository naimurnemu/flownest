import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  AssignUserRolePayload,
  CreateRolePayload,
  CreateUserByAdminPayload,
  CreateUserByAdminResponse,
  PermissionRecord,
  RoleRecord,
  SendUserPasswordResetResponse,
  UpdateRolePayload,
  UpdateRolePermissionsPayload,
  UpdateUserStatusPayload,
  UserRecord,
} from "../types/users.types";

export const usersApi = {
  list(): Promise<UserRecord[]> {
    return apiClient.get<UserRecord[]>(API_ENDPOINTS.users.list);
  },

  getById(userId: number): Promise<UserRecord> {
    return apiClient.get<UserRecord>(API_ENDPOINTS.users.detail(userId));
  },

  create(payload: CreateUserByAdminPayload): Promise<CreateUserByAdminResponse> {
    return apiClient.post<CreateUserByAdminResponse, CreateUserByAdminPayload>(
      API_ENDPOINTS.users.create,
      payload,
    );
  },

  sendPasswordReset(userId: number): Promise<SendUserPasswordResetResponse> {
    return apiClient.post<SendUserPasswordResetResponse, Record<string, never>>(
      API_ENDPOINTS.users.sendPasswordReset(userId),
      {},
    );
  },

  assignRole(
    userId: number,
    payload: AssignUserRolePayload,
  ): Promise<UserRecord> {
    return apiClient.patch<UserRecord, AssignUserRolePayload>(
      API_ENDPOINTS.users.assignRole(userId),
      payload,
    );
  },

  updateStatus(
    userId: number,
    payload: UpdateUserStatusPayload,
  ): Promise<UserRecord> {
    return apiClient.patch<UserRecord, UpdateUserStatusPayload>(
      API_ENDPOINTS.users.updateStatus(userId),
      payload,
    );
  },

  remove(userId: number): Promise<{ message: string }> {
    return apiClient.delete<{ message: string }>(
      API_ENDPOINTS.users.remove(userId),
    );
  },
};

export const rolesApi = {
  list(): Promise<RoleRecord[]> {
    return apiClient.get<RoleRecord[]>(API_ENDPOINTS.roles.list);
  },

  getById(roleId: number): Promise<RoleRecord> {
    return apiClient.get<RoleRecord>(API_ENDPOINTS.roles.detail(roleId));
  },

  create(payload: CreateRolePayload): Promise<RoleRecord> {
    return apiClient.post<RoleRecord, CreateRolePayload>(
      API_ENDPOINTS.roles.create,
      payload,
    );
  },

  update(roleId: number, payload: UpdateRolePayload): Promise<RoleRecord> {
    return apiClient.patch<RoleRecord, UpdateRolePayload>(
      API_ENDPOINTS.roles.update(roleId),
      payload,
    );
  },

  updatePermissions(
    roleId: number,
    payload: UpdateRolePermissionsPayload,
  ): Promise<RoleRecord> {
    return apiClient.put<RoleRecord, UpdateRolePermissionsPayload>(
      API_ENDPOINTS.roles.updatePermissions(roleId),
      payload,
    );
  },

  remove(roleId: number): Promise<{ message: string }> {
    return apiClient.delete<{ message: string }>(
      API_ENDPOINTS.roles.remove(roleId),
    );
  },
};

export const permissionsApi = {
  list(): Promise<PermissionRecord[]> {
    return apiClient.get<PermissionRecord[]>(API_ENDPOINTS.permissions.list);
  },
};
