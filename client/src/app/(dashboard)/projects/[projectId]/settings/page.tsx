import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ListTodo, Settings } from "lucide-react";

export const metadata: Metadata = {
  title: "Project Settings | FlowNest",
  description: "Update project name, lifecycle status, or remove the project.",
};

interface ProjectSettingsPageProps {
  params: Promise<{ projectId: string }>;
}

async function ProjectSettingsShell({ params }: ProjectSettingsPageProps) {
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
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ListTodo className="size-3.5" />
            <span>Tasks</span>
          </Link>
          <Link
            href={`/projects/${projectId}/settings`}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-primary-foreground"
          >
            <Settings className="size-3.5" />
            <span>Settings</span>
          </Link>
        </nav>
      </div>

      <section data-slot="project-settings-mount" data-project-id={projectId} />
    </div>
  );
}

export default function ProjectSettingsPage({
  params,
}: ProjectSettingsPageProps) {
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
        <h1 className="text-2xl font-bold tracking-tight">Project Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure project metadata, lifecycle state, and danger-zone actions.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-48 animate-pulse rounded-2xl border bg-muted/30" />
        }
      >
        <ProjectSettingsShell params={params} />
      </Suspense>
    </div>
  );
}
