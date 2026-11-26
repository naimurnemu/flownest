"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import {
  Bell,
  FolderKanban,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Settings,
  Shield,
  UserCog,
  Users,
} from "lucide-react";
import { UserAvatar } from "../shared/user-avatar";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";

export interface SidebarUserSummary {
  fullName: string;
  email: string;
  role: string;
}

export interface AppSidebarProps {
  user?: SidebarUserSummary | null;
  unreadNotificationsCount?: number;
  canViewAdminUsers?: boolean;
  canManageRoles?: boolean;
  onLogout?: () => void;
  className?: string;
}

export function AppSidebar({
  user,
  unreadNotificationsCount = 0,
  canViewAdminUsers = false,
  canManageRoles = false,
  onLogout,
  className,
}: AppSidebarProps) {
  const pathname = usePathname();

  const workspaceItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/teams", label: "Teams", icon: Users },
    { href: "/projects", label: "Projects", icon: FolderKanban },
    { href: "/invitations", label: "Invitations", icon: Mail },
    {
      href: "/notifications",
      label: "Notifications",
      icon: Bell,
      badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
    },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  const adminItems = [
    { href: "/admin/users", label: "Users", icon: UserCog, show: canViewAdminUsers },
    { href: "/admin/roles", label: "Roles", icon: Shield, show: canManageRoles },
    {
      href: "/admin/permissions",
      label: "Permissions",
      icon: KeyRound,
      show: canManageRoles,
    },
  ].filter((item) => item.show);

  return (
    <aside
      className={cn(
        "flex w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground",
        className,
      )}
    >
      <div className="flex h-16 items-center gap-2.5 border-b px-5 font-semibold tracking-tight">
        <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Layers className="size-4" />
        </span>
        <span className="text-base">FlowNest</span>
      </div>

      <nav className="flex-1 space-y-6 p-3">
        <div className="space-y-1">
          <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Workspace
          </p>
          {workspaceItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="size-4" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <Badge variant={isActive ? "secondary" : "default"}>
                    {item.badge}
                  </Badge>
                )}
              </Link>
            );
          })}
        </div>

        {adminItems.length > 0 && (
          <div className="space-y-1">
            <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Administration
            </p>
            {adminItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      {user && (
        <div className="border-t p-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <UserAvatar fullName={user.fullName} email={user.email} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.fullName}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="capitalize">
              {user.role}
            </Badge>
            {onLogout && (
              <Button variant="ghost" size="xs" onClick={onLogout}>
                <LogOut className="size-3.5" />
                <span>Sign out</span>
              </Button>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
