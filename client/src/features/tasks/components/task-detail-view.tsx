"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GitBranchPlus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TaskActivityTimeline } from "@/features/activity/components/task-activity-timeline";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { TaskCommentsPanel } from "@/features/comments/components/task-comments-panel";
import { useTeamDetail } from "@/features/teams/hooks/use-teams";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { APP_ROUTES } from "@/lib/constants/routes";
import { formatDateTime } from "@/lib/utils/format-date";
import { formatTaskStatus, type TaskPriority } from "@/types/common";
import { useDeleteTask, useTaskDetail } from "../hooks/use-tasks";
import { TaskFormDialog } from "./task-form-dialog";

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

function formatEditValue(val: unknown): string {
  if (val === null || val === undefined || val === "") return "None";
  if (Array.isArray(val)) return val.length > 0 ? val.join(", ") : "None";
  const str = String(val);
  if (str in PRIORITY_LABELS) return PRIORITY_LABELS[str as TaskPriority];
  return formatTaskStatus(str);
}

export function TaskDetailView({ taskId }: { taskId: number }) {
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const { can, isAdmin, isManager } = usePermissions(user);

  const taskQuery = useTaskDetail(taskId);
  const teamId = taskQuery.data?.teamId ?? 0;
  const teamQuery = useTeamDetail(teamId);
  const deleteTaskMutation = useDeleteTask();

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [subtaskDialogOpen, setSubtaskDialogOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (taskQuery.isLoading) {
    return <LoadingState variant="detail" />;
  }

  if (taskQuery.isError || !taskQuery.data) {
    return (
      <ErrorState
        message={getApiErrorMessage(taskQuery.error)}
        isNoResponse={isNoResponseError(taskQuery.error)}
        onRetry={() => taskQuery.refetch()}
      />
    );
  }

  const task = taskQuery.data;
  const canCreateTask = can(PERMISSIONS.TASKS_CREATE);
  const canUpdateTask = isAdmin || can(PERMISSIONS.TASKS_UPDATE);
  const canComment = can(PERMISSIONS.TASKS_COMMENT);
  const isTeamManager =
    isAdmin ||
    (isManager && Boolean(teamQuery.data && teamQuery.data.managerId === user?.id));
  const canDeleteTask = isTeamManager && can(PERMISSIONS.TASKS_DELETE);

  async function handleConfirmDelete() {
    try {
      await deleteTaskMutation.mutateAsync(taskId);
      toast.success("Task deleted");
      router.push(APP_ROUTES.projects.tasks(task.projectId));
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border bg-card p-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Link
              href={APP_ROUTES.projects.tasks(task.projectId)}
              className="font-medium text-primary hover:underline"
            >
              Project Tasks
            </Link>
            {task.parentTask && (
              <>
                <span>/</span>
                <Link
                  href={APP_ROUTES.tasks.detail(task.parentTask.id)}
                  className="font-medium text-primary hover:underline"
                >
                  Parent: TASK-{task.parentTask.taskNumber ?? task.parentTask.id}{" "}
                  {task.parentTask.title}
                </Link>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg bg-muted px-2 py-0.5 font-mono text-xs font-bold text-muted-foreground">
              TASK-{task.taskNumber ?? task.id}
            </span>
            <h2 className="text-xl font-bold">{task.title}</h2>
            <Badge variant="outline">{formatTaskStatus(task.status)}</Badge>
            <Badge
              variant={
                task.priority === "URGENT" || task.priority === "HIGH"
                  ? "destructive"
                  : "secondary"
              }
            >
              {PRIORITY_LABELS[task.priority] ?? task.priority}
            </Badge>
          </div>

          <p className="text-xs text-muted-foreground">
            Created by {task.creator?.fullName ?? "User"} &middot; Assignee:{" "}
            {task.assignee?.fullName ?? "Unassigned"} &middot;{" "}
            {formatDateTime(task.createdAt)}
            {task.lastEditedBy
              ? ` · Last edited by ${task.lastEditedBy.fullName}`
              : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canCreateTask && !task.parentTaskId && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSubtaskDialogOpen(true)}
            >
              <GitBranchPlus className="size-4" />
              <span>Add Subtask</span>
            </Button>
          )}
          {canUpdateTask && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditDialogOpen(true)}
            >
              <Pencil className="size-4" />
              <span>Edit</span>
            </Button>
          )}
          {canDeleteTask && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 className="size-4" />
              <span>Delete</span>
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Description</CardTitle>
          {task.feature && (
            <CardDescription>Feature: {task.feature}</CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="whitespace-pre-wrap text-sm">
            {task.description || "No description provided."}
          </p>
          {task.labels.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {task.labels.map((label) => (
                <Badge key={label} variant="secondary">
                  #{label}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {task.subTasks && task.subTasks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Subtasks ({task.subTasks.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y">
            {task.subTasks.map((sub) => (
              <div
                key={sub.id}
                className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
              >
                <Link
                  href={APP_ROUTES.tasks.detail(sub.id)}
                  className="text-sm font-medium hover:underline"
                >
                  <span className="mr-2 font-mono text-xs text-muted-foreground">
                    TASK-{sub.taskNumber ?? sub.id}
                  </span>
                  {sub.title}
                </Link>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{formatTaskStatus(sub.status)}</Badge>
                  <Badge variant="secondary">
                    {PRIORITY_LABELS[sub.priority] ?? sub.priority}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="comments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="comments">Comments</TabsTrigger>
          <TabsTrigger value="activity">Activity Timeline</TabsTrigger>
          <TabsTrigger value="edits">
            Edit History ({task.edits?.length ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="comments">
          <TaskCommentsPanel
            taskId={task.id}
            currentUserId={user?.id}
            canComment={canComment}
            isTeamManager={isTeamManager}
          />
        </TabsContent>

        <TabsContent value="activity">
          <TaskActivityTimeline taskId={task.id} />
        </TabsContent>

        <TabsContent value="edits">
          {!task.edits || task.edits.length === 0 ? (
            <p className="rounded-3xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              No field edits have been recorded on this task yet.
            </p>
          ) : (
            <div className="space-y-3">
              {task.edits.map((edit) => (
                <Card key={edit.id}>
                  <CardContent className="space-y-2 p-4 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        Edited by {edit.editor.fullName}
                      </span>
                      <span>{formatDateTime(edit.createdAt)}</span>
                    </div>
                    <div className="space-y-1.5 rounded-2xl bg-muted/40 p-3">
                      {Object.entries(edit.changes).map(([field, diff]) => (
                        <div key={field} className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium capitalize text-foreground">
                            {field}:
                          </span>
                          <span className="text-muted-foreground">
                            {formatEditValue(diff.old)}
                          </span>
                          <span className="text-muted-foreground">&rarr;</span>
                          <span className="font-medium text-foreground">
                            {formatEditValue(diff.new)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <TaskFormDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        teamId={task.teamId}
        projectId={task.projectId}
        team={teamQuery.data}
        editingTask={task}
      />

      <TaskFormDialog
        open={subtaskDialogOpen}
        onOpenChange={setSubtaskDialogOpen}
        teamId={task.teamId}
        projectId={task.projectId}
        team={teamQuery.data}
        parentTaskId={task.id}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={`Delete task "${task.title}"?`}
        description="This task and any nested subtasks will be permanently deleted."
        confirmLabel="Delete Task"
        isLoading={deleteTaskMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
