import type { SessionUser } from "../../types/api";

export const PERMISSIONS = {
  TEAMS_CREATE: "teams:create",
  TEAMS_MANAGE: "teams:manage",
  TEAMS_READ: "teams:read",
  USERS_SEARCH_BY_EMAIL: "users:search_by_email",
  PROJECTS_CREATE: "projects:create",
  PROJECTS_READ: "projects:read",
  PROJECTS_UPDATE: "projects:update",
  PROJECTS_DELETE: "projects:delete",
  TASKS_CREATE: "tasks:create",
  TASKS_READ: "tasks:read",
  TASKS_UPDATE: "tasks:update",
  TASKS_DELETE: "tasks:delete",
  TASKS_COMMENT: "tasks:comment",
  USERS_READ: "users:read",
  USERS_MANAGE: "users:manage",
  ROLES_MANAGE: "roles:manage",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS] | (string & {});

export const ROLE_DEFAULT_PERMISSIONS: Record<string, string[]> = {
  admin: Object.values(PERMISSIONS),
  manager: [
    PERMISSIONS.TEAMS_CREATE,
    PERMISSIONS.TEAMS_MANAGE,
    PERMISSIONS.TEAMS_READ,
    PERMISSIONS.USERS_SEARCH_BY_EMAIL,
    PERMISSIONS.PROJECTS_CREATE,
    PERMISSIONS.PROJECTS_READ,
    PERMISSIONS.PROJECTS_UPDATE,
    PERMISSIONS.PROJECTS_DELETE,
    PERMISSIONS.TASKS_CREATE,
    PERMISSIONS.TASKS_READ,
    PERMISSIONS.TASKS_UPDATE,
    PERMISSIONS.TASKS_DELETE,
    PERMISSIONS.TASKS_COMMENT,
  ],
  member: [
    PERMISSIONS.TEAMS_READ,
    PERMISSIONS.PROJECTS_READ,
    PERMISSIONS.TASKS_CREATE,
    PERMISSIONS.TASKS_READ,
    PERMISSIONS.TASKS_UPDATE,
    PERMISSIONS.TASKS_COMMENT,
  ],
};

export function resolveUserPermissions(
  user: Pick<SessionUser, "role" | "permissions"> | null | undefined,
): string[] {
  if (!user) return [];

  const explicit = (user.permissions ?? []).filter(
    (code): code is string => typeof code === "string" && code.length > 0,
  );
  if (explicit.length > 0) {
    return explicit;
  }

  const roleKey = user.role?.toLowerCase() ?? "";
  return ROLE_DEFAULT_PERMISSIONS[roleKey] ?? [];
}

export function hasPermission(
  user: Pick<SessionUser, "role" | "permissions"> | null | undefined,
  permission: PermissionCode,
): boolean {
  return resolveUserPermissions(user).includes(permission);
}

export function hasAllPermissions(
  user: Pick<SessionUser, "role" | "permissions"> | null | undefined,
  permissions: PermissionCode[],
): boolean {
  const granted = resolveUserPermissions(user);
  return permissions.every((permission) => granted.includes(permission));
}

export function hasAnyPermission(
  user: Pick<SessionUser, "role" | "permissions"> | null | undefined,
  permissions: PermissionCode[],
): boolean {
  const granted = resolveUserPermissions(user);
  return permissions.some((permission) => granted.includes(permission));
}

export function isAdminRole(role?: string | null): boolean {
  return role?.toLowerCase() === "admin";
}

export function isManagerRole(role?: string | null): boolean {
  return role?.toLowerCase() === "manager";
}
