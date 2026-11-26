import { Suspense } from "react";
import type { Metadata } from "next";
import { PageContainer } from "@/components/layouts/page-container";
import { LoadingState } from "@/components/shared/loading-state";
import { TaskDetailView } from "@/features/tasks";

export const metadata: Metadata = {
  title: "Task Details | Flow Nest",
  description:
    "Inspect task details, subtasks, discussion comments, activity, and edit history.",
};

interface TaskDetailPageProps {
  params: Promise<{ taskId: string }>;
}

async function TaskDetailShell({ params }: TaskDetailPageProps) {
  const { taskId } = await params;
  return <TaskDetailView taskId={Number(taskId)} />;
}

export default function TaskDetailPage({ params }: TaskDetailPageProps) {
  return (
    <PageContainer
      title="Task Details"
      description="Review task status, nested subtasks, team comments, and audit history."
      backHref="/dashboard"
      backLabel="Back to Workspace"
    >
      <Suspense fallback={<LoadingState variant="detail" />}>
        <TaskDetailShell params={params} />
      </Suspense>
    </PageContainer>
  );
}
