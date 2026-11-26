"use client";

import { useMemo } from "react";
import {
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  isAdminRole,
  isManagerRole,
  resolveUserPermissions,
  type PermissionCode,
} from "../lib/auth/permissions";
import { getStoredSessionUser } from "../lib/auth/session";
import type { SessionUser } from "../types/api";

export function usePermissions(
  explicitUser?: Pick<SessionUser, "role" | "permissions"> | null,
) {
  const user = useMemo(
    () => (explicitUser !== undefined ? explicitUser : getStoredSessionUser()),
    [explicitUser],
  );

  return useMemo(
    () => ({
      permissions: resolveUserPermissions(user),
      can: (permission: PermissionCode) => hasPermission(user, permission),
      canAll: (permissions: PermissionCode[]) =>
        hasAllPermissions(user, permissions),
      canAny: (permissions: PermissionCode[]) =>
        hasAnyPermission(user, permissions),
      isAdmin: isAdminRole(user?.role),
      isManager: isManagerRole(user?.role),
      isMember: user?.role?.toLowerCase() === "member",
    }),
    [user],
  );
}
