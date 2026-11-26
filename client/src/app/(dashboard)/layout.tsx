import type { ReactNode } from "react";
import Link from "next/link";
import {
  Bell,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Mail,
  Shield,
  UserCog,
  Users,
} from "lucide-react";

const WORKSPACE_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/teams", label: "Teams", icon: Users },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/invitations", label: "Invitations", icon: Mail },
  { href: "/notifications", label: "Notifications", icon: Bell },
] as const;

const ADMIN_NAV = [
  { href: "/admin/users", label: "Users", icon: UserCog },
  { href: "/admin/roles", label: "Roles & Permissions", icon: Shield },
] as const;

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-muted/15">
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground md:flex">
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
            {WORKSPACE_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Icon className="size-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="space-y-1">
            <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Administration
            </p>
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Icon className="size-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <div data-slot="sidebar-user-mount" className="border-t p-4" />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background/90 px-6 backdrop-blur">
          <div data-slot="header-breadcrumb-mount" />
          <div data-slot="header-actions-mount" className="flex items-center gap-2" />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
