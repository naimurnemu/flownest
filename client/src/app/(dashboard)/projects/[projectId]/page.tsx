import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ListTodo, Settings } from "lucide-react";
import { PageContainer } from "@/components/layouts/page-container";
import { LoadingState } from "@/components/shared/loading-state";
import { ProjectOverviewView } from "@/features/projects";

export const metadata: Metadata = {
  title: "Project Overview | Flow Nest",
  description: "Project summary, progress metrics, and recent task updates.",
};

interface ProjectDetailPageProps {
  params: Promise<{ projectId: string }>;
}

async function ProjectOverviewShell({ params }: ProjectDetailPageProps) {
  const { projectId } = await params;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <nav className="flex items-center gap-2 text-sm font-medium">
          <Link
            href={`/projects/${projectId}`}
            className="rounded-full bg-primary px-3.5 py-1.5 text-primary-foreground"
          >
            Overview
          </Link>
          <Link
            href={`/projects/${projectId}/tasks`}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ListTodo className="size-3.5" />
            <span>Tasks</span>
          </Link>
          <Link
            href={`/projects/${projectId}/settings`}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Settings className="size-3.5" />
            <span>Settings</span>
          </Link>
        </nav>
      </div>

      <ProjectOverviewView projectId={Number(projectId)} />
    </div>
  );
}

export default function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  return (
    <PageContainer
      title="Project Overview"
      description="Monitor project status, key deliverables, and team progress."
      backHref="/teams"
      backLabel="Back to Teams"
    >
      <Suspense fallback={<LoadingState variant="detail" />}>
        <ProjectOverviewShell params={params} />
      </Suspense>
    </PageContainer>
  );
}
