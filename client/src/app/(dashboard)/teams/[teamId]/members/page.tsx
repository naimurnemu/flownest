import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Settings, Users } from "lucide-react";
import { PageContainer } from "@/components/layouts/page-container";
import { LoadingState } from "@/components/shared/loading-state";
import { TeamMembersView } from "@/features/teams";

export const metadata: Metadata = {
  title: "Team Members | Flow Nest",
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

      <TeamMembersView teamId={Number(teamId)} />
    </div>
  );
}

export default function TeamMembersPage({ params }: TeamMembersPageProps) {
  return (
    <PageContainer
      title="Team Members"
      description="View active roster, invite registered users by email, or remove members."
      backHref="/teams"
      backLabel="All Teams"
    >
      <Suspense fallback={<LoadingState variant="detail" />}>
        <TeamMembersShell params={params} />
      </Suspense>
    </PageContainer>
  );
}
