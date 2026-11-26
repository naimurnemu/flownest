import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Settings, Users } from "lucide-react";
import { PageContainer } from "@/components/layouts/page-container";
import { LoadingState } from "@/components/shared/loading-state";
import { TeamSettingsView } from "@/features/teams";

export const metadata: Metadata = {
  title: "Team Settings | Flow Nest",
  description: "View and manage team configuration and ownership details.",
};

interface TeamSettingsPageProps {
  params: Promise<{ teamId: string }>;
}

async function TeamSettingsShell({ params }: TeamSettingsPageProps) {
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
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Users className="size-3.5" />
            <span>Members</span>
          </Link>
          <Link
            href={`/teams/${teamId}/settings`}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-primary-foreground"
          >
            <Settings className="size-3.5" />
            <span>Settings</span>
          </Link>
        </nav>
      </div>

      <TeamSettingsView teamId={Number(teamId)} />
    </div>
  );
}

export default function TeamSettingsPage({ params }: TeamSettingsPageProps) {
  return (
    <PageContainer
      title="Team Settings"
      description="Inspect team metadata, manager ownership, and workspace preferences."
      backHref="/teams"
      backLabel="All Teams"
    >
      <Suspense fallback={<LoadingState variant="detail" />}>
        <TeamSettingsShell params={params} />
      </Suspense>
    </PageContainer>
  );
}
