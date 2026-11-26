"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  FolderKanban,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  PanelLeft,
  Shield,
  UserCog,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState, NoResponseState } from "@/components/feedback/error-state";
import { DetailSkeleton } from "@/components/feedback/page-skeleton";
import { useMeQuery } from "@/hooks/api/use-auth";
import {
  useRealtimeNotifications,
  useUnreadCountQuery,
} from "@/hooks/api/use-notifications";
import { useAppDispatch, useAppSelector } from "@/hooks/use-store";
import { getErrorMessage, isNoResponseError } from "@/lib/api-client";
import { hasPermission } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { logout } from "@/store/slices/auth-slice";
import { toggleSidebar } from "@/store/slices/ui-slice";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  const { token, user, hydrated } = useAppSelector((state) => state.auth);
  const { sidebarOpen } = useAppSelector((state) => state.ui);

  const meQuery = useMeQuery(Boolean(hydrated && token));
  const canReadNotifications = hasPermission(user, "teams:read");
  const unreadQuery = useUnreadCountQuery(Boolean(hydrated && token && user && canReadNotifications));
  useRealtimeNotifications(token);

  useEffect(() => {
    if (hydrated && !token) {
      router.replace("/login");
    }
  }, [hydrated, token, router]);

  function handleLogout() {
    dispatch(logout());
    queryClient.clear();
    router.replace("/login");
  }

  if (!hydrated || !token || (meQuery.isLoading && !user)) {
    return (
      <div className="mx-auto w-full max-w-6xl p-6">
        <DetailSkeleton />
      </div>
    );
  }

  if (meQuery.isError && !user) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
        {isNoResponseError(meQuery.error) ? (
          <NoResponseState
            message={getErrorMessage(meQuery.error)}
            onRetry={() => meQuery.refetch()}
          />
        ) : (
          <ErrorState
            title="Failed to load profile"
            message={getErrorMessage(meQuery.error)}
            onRetry={() => meQuery.refetch()}
          />
        )}
        <Button variant="ghost" size="sm" onClick={handleLogout}>
          Sign out
        </Button>
      </div>
    );
  }

  const unreadCount = unreadQuery.data?.unreadCount ?? 0;
  const canViewUsers = hasPermission(user, "users:read");
  const canManageRoles = hasPermission(user, "roles:manage");

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, show: true },
    { href: "/teams", label: "Teams", icon: Users, show: hasPermission(user, "teams:read") },
    { href: "/projects", label: "Projects", icon: FolderKanban, show: hasPermission(user, "projects:read") },
    { href: "/invitations", label: "Invitations", icon: Mail, show: hasPermission(user, "teams:read") },
    {
      href: "/notifications",
      label: "Notifications",
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
      show: canReadNotifications,
    },
    { href: "/admin/users", label: "Users", icon: UserCog, show: canViewUsers },
    { href: "/admin/roles", label: "Roles & Permissions", icon: Shield, show: canManageRoles },
  ].filter((item) => item.show);

  return (
    <div className="flex min-h-screen bg-muted/15">
      {sidebarOpen && (
        <aside className="flex w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground">
          <div className="flex h-15 items-center gap-2.5 border-b px-5 font-semibold">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Layers className="size-4" />
            </div>
            <span>FlowNest</span>
          </div>

          <nav className="flex-1 space-y-1 p-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="size-4" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <Badge variant={active ? "secondary" : "default"}>
                      {item.badge}
                    </Badge>
                  )}
                </Link>
              );
            })}
          </nav>

          {user && (
            <div className="border-t p-4">
              <div className="truncate text-sm font-medium">{user.fullName}</div>
              <div className="truncate text-xs text-muted-foreground">{user.email}</div>
              <div className="mt-2 flex items-center justify-between">
                <Badge variant="outline" className="capitalize">
                  {user.role}
                </Badge>
                <Button variant="ghost" size="xs" onClick={handleLogout}>
                  <LogOut className="size-3.5" />
                  Sign out
                </Button>
              </div>
            </div>
          )}
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-15 items-center justify-between border-b bg-background/90 px-6 backdrop-blur">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => dispatch(toggleSidebar())}
            aria-label="Toggle sidebar"
          >
            <PanelLeft className="size-4" />
          </Button>

          <div className="flex items-center gap-2">
            {canReadNotifications && (
              <Link href="/notifications">
                <Button variant="outline" size="sm">
                  <Bell className="size-4" />
                  <span>Notifications</span>
                  {unreadCount > 0 && <Badge>{unreadCount}</Badge>}
                </Button>
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
