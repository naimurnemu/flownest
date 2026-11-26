import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, Shield, UserCog } from "lucide-react";
import { UsersManagementTable } from "@/features/users";

export const metadata: Metadata = {
  title: "Admin Users | Flow Nest",
  description: "Manage registered users, assign roles, and control account status.",
};

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Users Management</h1>
          <p className="text-sm text-muted-foreground">
            Inspect user accounts, assign system roles, and manage active status.
          </p>
        </div>

        <nav className="flex items-center gap-2 text-sm font-medium">
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-primary-foreground"
          >
            <UserCog className="size-3.5" />
            <span>Users</span>
          </Link>
          <Link
            href="/admin/roles"
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Shield className="size-3.5" />
            <span>Roles</span>
          </Link>
          <Link
            href="/admin/permissions"
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <KeyRound className="size-3.5" />
            <span>Permissions</span>
          </Link>
        </nav>
      </header>

      <UsersManagementTable />
    </div>
  );
}
