import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ListTodo, Settings } from "lucide-react";
import { PageContainer } from "@/components/layouts/page-container";
import { LoadingState } from "@/components/shared/loading-state";
import { ProjectTasksView } from "@/features/tasks";

export const metadata: Metadata = {
  title: "Project Tasks | Flow Nest",
  description: "View, filter, create, and organize tasks and subtasks.",
};

interface ProjectTasksPageProps {
  params: Promise<{ projectId: string }>;
}

async function ProjectTasksShell({ params }: ProjectTasksPageProps) {
  const { projectId } = await params;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <nav className="flex items-center gap-2 text-sm font-medium">
          <Link
            href={`/projects/${projectId}`}
            className="rounded-full px-3.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Overview
          </Link>
          <Link
            href={`/projects/${projectId}/tasks`}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-primary-foreground"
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

      <ProjectTasksView projectId={Number(projectId)} />
    </div>
  );
}

export default function ProjectTasksPage({ params }: ProjectTasksPageProps) {
  return (
    <PageContainer
      title="Project Tasks"
      description="Manage top-level tasks, nested subtasks, assignees, and priorities."
      backHref="/teams"
      backLabel="Back to Teams"
    >
      <Suspense fallback={<LoadingState variant="detail" />}>
        <ProjectTasksShell params={params} />
      </Suspense>
    </PageContainer>
  );
}
