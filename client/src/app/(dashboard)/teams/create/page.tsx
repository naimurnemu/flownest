import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Create Team | FlowNest",
  description: "Create a new team and invite members.",
};

export default function CreateTeamPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <Link
          href="/teams"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Teams</span>
        </Link>

        <h1 className="text-2xl font-bold tracking-tight">Create a Team</h1>
        <p className="text-sm text-muted-foreground">
          Set up a dedicated team workspace to manage members and projects.
        </p>
      </div>

      <section
        data-slot="create-team-form-mount"
        className="rounded-2xl border bg-card p-6 text-card-foreground shadow-xs"
      />
    </div>
  );
}
