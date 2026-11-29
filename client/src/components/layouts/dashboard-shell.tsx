"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Button } from "@/components/ui/button";
import {
  useCurrentUser,
  useLogout,
  useProactiveTokenRefresh,
} from "@/features/auth/hooks/use-auth";
import {
  useRealtimeNotifications,
  useUnreadNotificationsCount,
} from "@/features/notifications/hooks/use-notifications";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { PERMISSIONS } from "@/lib/auth/permissions";
import {
  hasRecoverableSession,
  subscribeToSessionChanges,
} from "@/lib/auth/session";
import { APP_ROUTES } from "@/lib/constants/routes";
import { useAppDispatch, useAppSelector } from "@/store";
import { toggleSidebar } from "@/store/slices/ui.slice";
import { AppHeader } from "./app-header";
import { AppSidebar } from "./app-sidebar";

export function DashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);

  const [mounted, setMounted] = useState(false);
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    const hasSession = hasRecoverableSession();
    setHasToken(hasSession);
    setMounted(true);

    if (!hasSession) {
      router.replace(APP_ROUTES.login);
    }

    return subscribeToSessionChanges(() => {
      const stillValid = hasRecoverableSession();
      setHasToken(stillValid);
      if (!stillValid) {
        router.replace(APP_ROUTES.login);
      }
    });
  }, [router]);

  useProactiveTokenRefresh(mounted && hasToken);

  const meQuery = useCurrentUser(mounted && hasToken);
  const user = meQuery.data ?? null;
  const { can, isAdmin } = usePermissions(user);
  const handleLogout = useLogout();

  const canReadNotifications = can(PERMISSIONS.TEAMS_READ);
  const unreadQuery = useUnreadNotificationsCount(
    Boolean(mounted && hasToken && user && canReadNotifications),
  );
  useRealtimeNotifications(Boolean(mounted && hasToken && user));

  if (!mounted || !hasToken || (meQuery.isLoading && !user)) {
    return (
      <div className="mx-auto w-full max-w-6xl p-6">
        <LoadingState variant="detail" />
      </div>
    );
  }

  if (meQuery.isError && !user) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
        <ErrorState
          title="Unable to load session"
          message={getApiErrorMessage(meQuery.error)}
          isNoResponse={isNoResponseError(meQuery.error)}
          onRetry={() => meQuery.refetch()}
        />
        <Button variant="ghost" size="sm" onClick={handleLogout}>
          Sign out
        </Button>
      </div>
    );
  }

  const unreadCount = unreadQuery.data?.unreadCount ?? 0;

  return (
    <div className="flex min-h-screen bg-muted/15">
      {sidebarOpen && (
        <AppSidebar
          user={user}
          unreadNotificationsCount={unreadCount}
          canViewAdminUsers={can(PERMISSIONS.USERS_READ)}
          canManageRoles={can(PERMISSIONS.ROLES_MANAGE)}
          isAdmin={isAdmin}
          onLogout={handleLogout}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          user={user}
          unreadNotificationsCount={unreadCount}
          onToggleSidebar={() => dispatch(toggleSidebar())}
          onLogout={handleLogout}
        />
        <main className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
