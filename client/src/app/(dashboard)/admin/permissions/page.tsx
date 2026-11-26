import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, Shield, UserCog } from "lucide-react";
import { PermissionsCatalogView } from "@/features/users";

export const metadata: Metadata = {
  title: "Admin Permissions | Flow Nest",
  description: "Inspect system permission codes and role mappings.",
};

export default function AdminPermissionsPage() {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Access Capabilities
          </h1>
          <p className="text-sm text-muted-foreground">
            Review available workspace capabilities and see which roles include them.
          </p>
        </div>

        <nav className="flex items-center gap-2 text-sm font-medium">
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-primary-foreground"
          >
            <KeyRound className="size-3.5" />
            <span>Permissions</span>
          </Link>
        </nav>
      </header>

      <PermissionsCatalogView />
    </div>
  );
}
