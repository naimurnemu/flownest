import type { PermissionDto, RoleDto, UserDto } from "@/types/api";

export type UserRecord = UserDto;
export type RoleRecord = RoleDto;
export type PermissionRecord = PermissionDto;

export interface AssignUserRolePayload {
  roleId: number;
}

export interface UpdateUserStatusPayload {
  isActive: boolean;
}

export interface CreateRolePayload {
  name: string;
  description?: string;
}

export interface UpdateRolePayload {
  name?: string;
  description?: string;
}

export interface UpdateRolePermissionsPayload {
  permissions: string[];
}
