"use client";

import { useState, type ReactNode } from "react";
import { AppHeader } from "./app-header";
import { AppSidebar, type SidebarUserSummary } from "./app-sidebar";

export interface DashboardShellProps {
  children: ReactNode;
  user?: SidebarUserSummary | null;
  unreadNotificationsCount?: number;
  canViewAdminUsers?: boolean;
  canManageRoles?: boolean;
  defaultSidebarOpen?: boolean;
  onLogout?: () => void;
}

export function DashboardShell({
  children,
  user,
  unreadNotificationsCount = 0,
  canViewAdminUsers = false,
  canManageRoles = false,
  defaultSidebarOpen = true,
  onLogout,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(defaultSidebarOpen);

  return (
    <div className="flex min-h-screen bg-muted/15">
      {sidebarOpen && (
        <AppSidebar
          user={user}
          unreadNotificationsCount={unreadNotificationsCount}
          canViewAdminUsers={canViewAdminUsers}
          canManageRoles={canManageRoles}
          onLogout={onLogout}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          user={user}
          unreadNotificationsCount={unreadNotificationsCount}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
          onLogout={onLogout}
        />
        <main className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
