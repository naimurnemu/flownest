import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ListTodo, Settings } from "lucide-react";

export const metadata: Metadata = {
  title: "Project Tasks | FlowNest",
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

        <div data-slot="project-task-actions-mount" data-project-id={projectId} />
      </div>

      <section data-slot="project-tasks-mount" data-project-id={projectId} />
    </div>
  );
}

export default function ProjectTasksPage({ params }: ProjectTasksPageProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/teams"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Teams</span>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Project Tasks</h1>
        <p className="text-sm text-muted-foreground">
          Manage top-level tasks, nested subtasks, assignees, and priorities.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-48 animate-pulse rounded-2xl border bg-muted/30" />
        }
      >
        <ProjectTasksShell params={params} />
      </Suspense>
    </div>
  );
}
