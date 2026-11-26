import type { CurrentUserProfile } from "@/types/api";

const ROLE_FALLBACK_PERMISSIONS: Record<string, string[]> = {
  admin: [
    "users:read",
    "users:manage",
    "roles:manage",
    "teams:read",
    "projects:read",
    "tasks:read",
  ],
  manager: [
    "teams:create",
    "teams:read",
    "teams:manage",
    "users:search_by_email",
    "projects:create",
    "projects:read",
    "projects:update",
    "projects:delete",
    "tasks:create",
    "tasks:read",
    "tasks:update",
    "tasks:delete",
    "tasks:comment",
  ],
  member: [
    "teams:read",
    "projects:read",
    "tasks:create",
    "tasks:read",
    "tasks:comment",
  ],
};

export function hasPermission(user: CurrentUserProfile | null, permission: string): boolean {
  if (!user) return false;

  const explicit = (user.permissions ?? []).filter((p): p is string => typeof p === "string" && p.length > 0);
  if (explicit.length > 0) {
    return explicit.includes(permission);
  }

  const roleKey = user.role?.toLowerCase() ?? "";
  return ROLE_FALLBACK_PERMISSIONS[roleKey]?.includes(permission) ?? false;
}

export function isManagerUser(user: CurrentUserProfile | null): boolean {
  return user?.role?.toLowerCase() === "manager";
}

export function isAdminUser(user: CurrentUserProfile | null): boolean {
  return user?.role?.toLowerCase() === "admin";
}
