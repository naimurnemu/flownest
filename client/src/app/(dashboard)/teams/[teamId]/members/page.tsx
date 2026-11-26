import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Settings, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "Team Members | FlowNest",
  description: "Manage team roster, look up users, and send invitations.",
};

interface TeamMembersPageProps {
  params: Promise<{ teamId: string }>;
}

async function TeamMembersShell({ params }: TeamMembersPageProps) {
  const { teamId } = await params;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <nav className="flex items-center gap-2 text-sm font-medium">
          <Link
            href={`/teams/${teamId}`}
            className="rounded-full px-3.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Overview
          </Link>
          <Link
            href={`/teams/${teamId}/members`}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-primary-foreground"
          >
            <Users className="size-3.5" />
            <span>Members</span>
          </Link>
          <Link
            href={`/teams/${teamId}/settings`}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Settings className="size-3.5" />
            <span>Settings</span>
          </Link>
        </nav>
      </div>

      <section data-slot="team-members-mount" data-team-id={teamId} />
    </div>
  );
}

export default function TeamMembersPage({ params }: TeamMembersPageProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/teams"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          <span>All Teams</span>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Team Members</h1>
        <p className="text-sm text-muted-foreground">
          View active roster, invite registered users by email, or remove members.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-48 animate-pulse rounded-2xl border bg-muted/30" />
        }
      >
        <TeamMembersShell params={params} />
      </Suspense>
    </div>
  );
}
