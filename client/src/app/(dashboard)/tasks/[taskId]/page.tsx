import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Task Details | FlowNest",
  description: "Inspect task details, subtasks, discussion comments, activity, and edit history.",
};

interface TaskDetailPageProps {
  params: Promise<{ taskId: string }>;
}

async function TaskDetailShell({ params }: TaskDetailPageProps) {
  const { taskId } = await params;

  return (
    <div className="space-y-6">
      <section data-slot="task-detail-mount" data-task-id={taskId} />
      <section data-slot="task-subtasks-mount" data-task-id={taskId} />
      <section data-slot="task-discussions-mount" data-task-id={taskId} />
    </div>
  );
}

export default function TaskDetailPage({ params }: TaskDetailPageProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Workspace</span>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Task Details</h1>
        <p className="text-sm text-muted-foreground">
          Review task status, nested subtasks, team comments, and audit history.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-2xl border bg-muted/30" />
        }
      >
        <TaskDetailShell params={params} />
      </Suspense>
    </div>
  );
}
