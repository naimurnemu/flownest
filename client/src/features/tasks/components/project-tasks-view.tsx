"use client";

import { useState } from "react";
import Link from "next/link";
import {
  GitBranchPlus,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { useProjectDetail } from "@/features/projects/hooks/use-projects";
import { useTeamDetail } from "@/features/teams/hooks/use-teams";
import { useDebounce } from "@/hooks/use-debounce";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { APP_ROUTES } from "@/lib/constants/routes";
import { formatDate } from "@/lib/utils/format-date";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  setTaskPriorityFilter,
  setTaskSearchQuery,
  setTaskStatusFilter,
} from "@/store/slices/ui.slice";
import {
  DEFAULT_BOARD_SECTIONS,
  formatTaskStatus,
  type TaskPriority,
  type TaskStatus,
} from "@/types/common";
import { useDeleteTask, useProjectTasks } from "../hooks/use-tasks";
import type { TaskRecord } from "../types/tasks.types";
import { TaskFormDialog } from "./task-form-dialog";

const FILTER_PRIORITIES: Array<TaskPriority | "ALL"> = [
  "ALL",
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
];

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export function ProjectTasksView({ projectId }: { projectId: number }) {
  const dispatch = useAppDispatch();
  const { data: user } = useCurrentUser();
  const { can, isAdmin, isManager } = usePermissions(user);

  const { taskStatusFilter, taskPriorityFilter, taskSearchQuery } =
    useAppSelector((state) => state.ui);
  const debouncedSearch = useDebounce(taskSearchQuery, 250);

  const projectQuery = useProjectDetail(projectId);
  const teamId = projectQuery.data?.teamId ?? 0;
  const teamQuery = useTeamDetail(teamId);
  const tasksQuery = useProjectTasks(teamId, projectId);
  const deleteTaskMutation = useDeleteTask();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [parentTaskId, setParentTaskId] = useState<number | undefined>(
    undefined,
  );
  const [deletingTask, setDeletingTask] = useState<TaskRecord | null>(null);

  if (projectQuery.isLoading || tasksQuery.isLoading) {
    return <LoadingState variant="cards" count={3} />;
  }

  if (projectQuery.isError || tasksQuery.isError) {
    const err = projectQuery.error ?? tasksQuery.error;
    return (
      <ErrorState
        message={getApiErrorMessage(err)}
        isNoResponse={isNoResponseError(err)}
        onRetry={() => {
          projectQuery.refetch();
          tasksQuery.refetch();
        }}
      />
    );
  }

  const canCreateTask = can(PERMISSIONS.TASKS_CREATE);
  const canUpdateTask = isAdmin || can(PERMISSIONS.TASKS_UPDATE);
  const canDeleteTask =
    (isAdmin ||
      (isManager &&
        Boolean(teamQuery.data && teamQuery.data.managerId === user?.id))) &&
    can(PERMISSIONS.TASKS_DELETE);

  const allTasks = tasksQuery.data ?? [];
  const filterStatuses: string[] = [
    "ALL",
    ...Array.from(
      new Set([
        ...(teamQuery.data?.boardSections?.length
          ? teamQuery.data.boardSections
          : DEFAULT_BOARD_SECTIONS),
        ...allTasks.map((t) => formatTaskStatus(t.status)),
      ]),
    ),
  ];

  const filteredTasks = allTasks.filter((task) => {
    const displayStatus = formatTaskStatus(task.status);
    const matchesStatus =
      taskStatusFilter === "ALL" ||
      task.status === taskStatusFilter ||
      displayStatus === taskStatusFilter;
    const matchesPriority =
      taskPriorityFilter === "ALL" || task.priority === taskPriorityFilter;
    const q = debouncedSearch.trim().toLowerCase();
    const displayNum = task.taskNumber ?? task.id;
    const matchesSearch =
      !q ||
      `task-${displayNum}`.includes(q) ||
      String(displayNum) === q ||
      task.title.toLowerCase().includes(q) ||
      (task.feature ?? "").toLowerCase().includes(q) ||
      task.labels.some((lbl) => lbl.toLowerCase().includes(q));
    return matchesStatus && matchesPriority && matchesSearch;
  });

  function openNewTask(parentId?: number) {
    setEditingTask(null);
    setParentTaskId(parentId);
    setDialogOpen(true);
  }

  function openEditTask(task: TaskRecord) {
    setEditingTask(task);
    setParentTaskId(undefined);
    setDialogOpen(true);
  }

  async function handleConfirmDeleteTask() {
    if (!deletingTask) return;
    try {
      await deleteTaskMutation.mutateAsync(deletingTask.id);
      toast.success("Task deleted");
      setDeletingTask(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Input
            className="w-64"
            placeholder="Search title, feature, label..."
            value={taskSearchQuery}
            onChange={(e) => dispatch(setTaskSearchQuery(e.target.value))}
          />

          <Select
            value={taskStatusFilter}
            onValueChange={(val) => {
              if (val) dispatch(setTaskStatusFilter(val as TaskStatus | "ALL"));
            }}
          >
            <SelectTrigger className="w-40">
              <SelectValue>
                {taskStatusFilter === "ALL"
                  ? "All Sections"
                  : formatTaskStatus(taskStatusFilter)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {filterStatuses.map((st) => (
                <SelectItem key={st} value={st}>
                  {st === "ALL" ? "All Sections" : st}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={taskPriorityFilter}
            onValueChange={(val) => {
              if (val)
                dispatch(setTaskPriorityFilter(val as TaskPriority | "ALL"));
            }}
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FILTER_PRIORITIES.map((pr) => (
                <SelectItem key={pr} value={pr}>
                  {pr === "ALL" ? "All Priorities" : PRIORITY_LABELS[pr]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {canCreateTask && (
          <Button size="sm" onClick={() => openNewTask()}>
            <Plus className="size-4" />
            <span>New Task</span>
          </Button>
        )}
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          title="No matching tasks"
          description="Create a new task or clear your active search and filters."
          action={
            canCreateTask ? (
              <Button size="sm" onClick={() => openNewTask()}>
                <Plus className="size-4" />
                <span>Create Task</span>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <Card key={task.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold text-muted-foreground">
                        TASK-{task.taskNumber ?? task.id}
                      </span>
                      <Link
                        href={APP_ROUTES.tasks.detail(task.id)}
                        className="text-base font-semibold hover:underline"
                      >
                        {task.title}
                      </Link>
                      <Badge variant="outline">
                        {formatTaskStatus(task.status)}
                      </Badge>
                      <Badge
                        variant={
                          task.priority === "URGENT" || task.priority === "HIGH"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {PRIORITY_LABELS[task.priority] ?? task.priority}
                      </Badge>
                      {task.feature && (
                        <Badge variant="outline">{task.feature}</Badge>
                      )}
                    </div>
                    {task.description && (
                      <CardDescription className="line-clamp-2">
                        {task.description}
                      </CardDescription>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {canCreateTask && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => openNewTask(task.id)}
                      >
                        <GitBranchPlus className="size-3.5" />
                        <span>Subtask</span>
                      </Button>
                    )}
                    <Link href={APP_ROUTES.tasks.detail(task.id)}>
                      <Button variant="outline" size="xs">
                        <MessageSquare className="size-3.5" />
                        <span>Details</span>
                      </Button>
                    </Link>
                    {canUpdateTask && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => openEditTask(task)}
                        aria-label="Edit task"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                    )}
                    {canDeleteTask && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setDeletingTask(task)}
                        aria-label="Delete task"
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 pt-0">
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span>
                    Assignee: {task.assignee?.fullName ?? "Unassigned"}
                  </span>
                  <span>&middot;</span>
                  <span>Created by {task.creator?.fullName ?? "User"}</span>
                  <span>&middot;</span>
                  <span>{formatDate(task.createdAt)}</span>
                  {task.labels.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {task.labels.map((lbl) => (
                        <span
                          key={lbl}
                          className="rounded-full bg-muted px-2 py-0.5 text-[11px]"
                        >
                          #{lbl}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {task.subTasks && task.subTasks.length > 0 && (
                  <div className="space-y-2 rounded-2xl border bg-muted/20 p-3">
                    <p className="text-xs font-medium text-muted-foreground">
                      Subtasks ({task.subTasks.length})
                    </p>
                    <div className="space-y-1.5">
                      {task.subTasks.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between gap-2 text-sm"
                        >
                          <Link
                            href={APP_ROUTES.tasks.detail(sub.id)}
                            className="truncate hover:underline"
                          >
                            <span className="mr-1.5 font-mono text-xs text-muted-foreground">
                              TASK-{sub.taskNumber ?? sub.id}
                            </span>
                            {sub.title}
                          </Link>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {sub.assignee?.fullName ?? "Unassigned"}
                            </span>
                            <Badge variant="outline" className="text-[11px]">
                              {formatTaskStatus(sub.status)}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {teamId > 0 && (
        <TaskFormDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          teamId={teamId}
          projectId={projectId}
          team={teamQuery.data}
          editingTask={editingTask}
          parentTaskId={parentTaskId}
        />
      )}

      <ConfirmDialog
        open={deletingTask !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingTask(null);
        }}
        title={`Delete task "${deletingTask?.title ?? ""}"?`}
        description="This task and all of its subtasks will be deleted."
        confirmLabel="Delete Task"
        isLoading={deleteTaskMutation.isPending}
        onConfirm={handleConfirmDeleteTask}
      />
    </div>
  );
}
