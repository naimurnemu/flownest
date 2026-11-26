import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

export const metadata: Metadata = {
  title: "Teams | FlowNest",
  description: "View and manage the teams you lead or belong to.",
};

export default function TeamsPage() {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Teams</h1>
          <p className="text-sm text-muted-foreground">
            Collaborate across teams you manage or participate in.
          </p>
        </div>

        <Link
          href="/teams/create"
          className="inline-flex h-9 items-center gap-1.5 rounded-4xl bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
        >
          <Plus className="size-4" />
          <span>Create Team</span>
        </Link>
      </header>

      <section data-slot="teams-list-mount" />
    </div>
  );
}
