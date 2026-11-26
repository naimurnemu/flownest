import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

export const metadata: Metadata = {
  title: "Dashboard | FlowNest",
  description: "Overview of your teams, projects, invitations, and notifications.",
};

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Track your teams, active projects, pending invitations, and recent updates.
          </p>
        </div>

        <Link
          href="/teams/create"
          className="inline-flex h-9 items-center gap-1.5 rounded-4xl bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
        >
          <Plus className="size-4" />
          <span>New Team</span>
        </Link>
      </header>

      <section data-slot="dashboard-metrics-mount" />
      <section data-slot="dashboard-activity-mount" />
    </div>
  );
}
