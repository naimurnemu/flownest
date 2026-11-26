import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Settings, Users } from "lucide-react";
import { PageContainer } from "@/components/layouts/page-container";
import { LoadingState } from "@/components/shared/loading-state";
import { TeamOverviewView } from "@/features/teams";

export const metadata: Metadata = {
  title: "Team Overview | Flow Nest",
  description: "Team summary, projects, and recent collaboration.",
};

interface TeamDetailPageProps {
  params: Promise<{ teamId: string }>;
}

async function TeamOverviewShell({ params }: TeamDetailPageProps) {
  const { teamId } = await params;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <nav className="flex items-center gap-2 text-sm font-medium">
          <Link
            href={`/teams/${teamId}`}
            className="rounded-full bg-primary px-3.5 py-1.5 text-primary-foreground"
          >
            Overview
          </Link>
          <Link
            href={`/teams/${teamId}/members`}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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

      <TeamOverviewView teamId={Number(teamId)} />
    </div>
  );
}

export default function TeamDetailPage({ params }: TeamDetailPageProps) {
  return (
    <PageContainer
      title="Team Overview"
      description="Manage projects and inspect team activity."
      backHref="/teams"
      backLabel="All Teams"
    >
      <Suspense fallback={<LoadingState variant="detail" />}>
        <TeamOverviewShell params={params} />
      </Suspense>
    </PageContainer>
  );
}
