"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import {
  Activity,
  Briefcase,
  FolderKanban,
  Kanban,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Settings,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react";
import { UserAvatar } from "../shared/user-avatar";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";

export interface SidebarUserSummary {
  fullName: string;
  email: string;
  avatarUrl?: string | null;
  role: string;
}

export interface AppSidebarProps {
  collapsed?: boolean;
  user?: SidebarUserSummary | null;
  unreadNotificationsCount?: number;
  canViewAdminUsers?: boolean;
  canManageRoles?: boolean;
  isAdmin?: boolean;
  onLogout?: () => void;
  className?: string;
}

export function AppSidebar({
  collapsed = false,
  user,
  canViewAdminUsers = false,
  canManageRoles = false,
  isAdmin = false,
  onLogout,
  className,
}: AppSidebarProps) {
  const pathname = usePathname();

  const workspaceItems: Array<{
    href: string;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { href: "/overview", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard", label: "Board", icon: Kanban },
    { href: "/teams", label: "Teams", icon: Users },
    { href: "/invitations", label: "Invitations", icon: Mail },
    { href: "/activity", label: "Activity", icon: Activity },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  const adminItems = [
    { href: "/admin/users", label: "Users", icon: Users, show: canViewAdminUsers },
    {
      href: "/admin/managers",
      label: "Managers",
      icon: Briefcase,
      show: canViewAdminUsers,
    },
    {
      href: "/admin/admins",
      label: "Admins",
      icon: ShieldCheck,
      show: canViewAdminUsers,
    },
    {
      href: "/admin/teams",
      label: "All Teams",
      icon: Layers,
      show: isAdmin || canViewAdminUsers,
    },
    {
      href: "/admin/projects",
      label: "All Projects",
      icon: FolderKanban,
      show: isAdmin || canViewAdminUsers,
    },
    {
      href: "/admin/activities",
      label: "Activities",
      icon: Activity,
      show: isAdmin || canViewAdminUsers,
    },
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
        "flex shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground transition-[width] duration-200",
        collapsed ? "w-16" : "w-64",
        className,
      )}
    >
      <div
        className={cn(
          "flex h-16 items-center border-b font-semibold tracking-tight",
          collapsed ? "justify-center px-2" : "gap-2.5 px-5",
        )}
        title={collapsed ? "Flow Nest" : undefined}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Layers className="size-4" />
        </span>
        {!collapsed && <span className="truncate text-base">Flow Nest</span>}
      </div>

      <nav className={cn("flex-1", collapsed ? "space-y-2 p-2" : "space-y-6 p-3")}>
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Workspace
            </p>
          )}
          {workspaceItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                aria-label={collapsed ? item.label : undefined}
                className={cn(
                  "group/nav relative flex items-center rounded-xl text-sm font-medium transition-colors",
                  collapsed
                    ? "justify-center p-2.5"
                    : "justify-between px-3 py-2",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="size-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </span>
                {!collapsed && item.badge !== undefined && (
                  <Badge variant={isActive ? "secondary" : "default"}>
                    {item.badge}
                  </Badge>
                )}
                {collapsed && item.badge !== undefined && (
                  <span className="absolute top-1.5 right-1.5 flex size-2 rounded-full bg-destructive ring-2 ring-sidebar" />
                )}
                {collapsed && (
                  <span className="pointer-events-none absolute left-full z-40 ml-2.5 hidden whitespace-nowrap rounded-lg bg-foreground px-2.5 py-1 text-xs font-medium text-background shadow-md group-hover/nav:block">
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {adminItems.length > 0 && (
          <div className="space-y-1">
            {collapsed ? (
              <div
                role="separator"
                aria-label="Administration"
                className="mx-1.5 my-2.5 border-t border-border"
              />
            ) : (
              <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Administration
              </p>
            )}
            {adminItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  className={cn(
                    "group/nav relative flex items-center rounded-xl text-sm font-medium transition-colors",
                    collapsed ? "justify-center p-2.5" : "gap-2.5 px-3 py-2",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                  {collapsed && (
                    <span className="pointer-events-none absolute left-full z-40 ml-2.5 hidden whitespace-nowrap rounded-lg bg-foreground px-2.5 py-1 text-xs font-medium text-background shadow-md group-hover/nav:block">
                      {item.label}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      {user && (
        <div
          className={cn(
            "border-t",
            collapsed
              ? "flex flex-col items-center gap-2.5 px-2 py-3"
              : "space-y-3 p-4",
          )}
        >
          {collapsed ? (
            <>
              <div title={`${user.fullName} (${user.role})`}>
                <UserAvatar
                  fullName={user.fullName}
                  email={user.email}
                  avatarUrl={user.avatarUrl}
                  size="sm"
                />
              </div>
              {onLogout && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={onLogout}
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="size-3.5" />
                </Button>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5">
                <UserAvatar
                  fullName={user.fullName}
                  email={user.email}
                  avatarUrl={user.avatarUrl}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{user.fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </p>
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
            </>
          )}
        </div>
      )}
    </aside>
  );
}
