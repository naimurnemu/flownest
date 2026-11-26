export const USERS_FEATURE_KEY = "users" as const;

export interface UserRoleRef {
  id?: number;
  name: string;
}

export interface UserRecord {
  id: number;
  email: string;
  fullName: string;
  isActive: boolean;
  role: UserRoleRef;
  createdAt?: string;
  updatedAt?: string;
}

export interface AssignUserRoleInput {
  roleId: number;
}

export interface UpdateUserStatusInput {
  isActive: boolean;
}
