import type { PermissionDto, RoleDto, UserDto } from "@/types/api";

export type UserRecord = UserDto;
export type RoleRecord = RoleDto;
export type PermissionRecord = PermissionDto;

export interface CreateUserByAdminPayload {
  fullName: string;
  email: string;
  roleId?: number;
  roleName?: string;
  password?: string;
}

export interface CreateUserByAdminResponse {
  user: UserRecord;
  emailSent: boolean;
  message: string;
}

export interface SendUserPasswordResetResponse {
  emailSent: boolean;
  message: string;
}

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
