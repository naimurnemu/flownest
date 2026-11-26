"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  GitBranchPlus,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DetailSkeleton } from "@/components/feedback/page-skeleton";
import { QueryBoundary } from "@/components/feedback/query-boundary";
import { TaskFormDialog } from "@/components/tasks/task-form-dialog";
import { useProjectQuery, useUpdateProjectMutation } from "@/hooks/api/use-projects";
import { useDeleteTaskMutation, useProjectTasksQuery } from "@/hooks/api/use-tasks";
import { useTeamQuery } from "@/hooks/api/use-teams";
import { useAppDispatch, useAppSelector } from "@/hooks/use-store";
import { getErrorMessage } from "@/lib/api-client";
import { hasPermission, isManagerUser } from "@/lib/permissions";
import {
  setTaskSearchQuery,
  setTaskStatusFilter,
} from "@/store/slices/ui-slice";
import type { ProjectStatus, TaskItem, TaskStatus } from "@/types/api";

const FILTER_STATUSES: Array<TaskStatus | "ALL"> = [
  "ALL",
  "TODO",
  "IN_PROGRESS",
  "REVIEW",
  "DONE",
  "CANCELLED",
];

const PROJECT_STATUSES: ProjectStatus[] = ["pending", "active", "completed"];

function ProjectDetailContent({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId: rawProjectId } = use(params);
  const projectId = Number(rawProjectId);

  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { taskStatusFilter, taskSearchQuery } = useAppSelector((state) => state.ui);

  const projectQuery = useProjectQuery(projectId);
  const teamId = projectQuery.data?.teamId ?? 0;

  const teamQuery = useTeamQuery(teamId);
  const tasksQuery = useProjectTasksQuery(teamId, projectId);
  const updateProjectMutation = useUpdateProjectMutation(teamId);
  const deleteTaskMutation = useDeleteTaskMutation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [parentTaskId, setParentTaskId] = useState<number | undefined>(undefined);

  const canCreateTask = hasPermission(user, "tasks:create");
  const isTeamManager =
    Boolean(teamQuery.data && user && teamQuery.data.managerId === user.id) &&
    isManagerUser(user);

  function openNewTask(parentId?: number) {
    setEditingTask(null);
    setParentTaskId(parentId);
    setDialogOpen(true);
  }

  function openEditTask(task: TaskItem) {
    setEditingTask(task);
    setParentTaskId(undefined);
    setDialogOpen(true);
  }

  async function handleProjectStatusChange(status: ProjectStatus) {
    try {
      await updateProjectMutation.mutateAsync({
        projectId,
        payload: { status },
      });
      toast.success("Project status updated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDeleteTask(id: number) {
    try {
      await deleteTaskMutation.mutateAsync(id);
      toast.success("Task deleted");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <QueryBoundary
      isLoading={projectQuery.isLoading}
      isError={projectQuery.isError}
      error={projectQuery.error}
      data={projectQuery.data}
      loadingFallback={<DetailSkeleton />}
      onRetry={() => projectQuery.refetch()}
    >
      {(project) => {
        const allTasks = tasksQuery.data ?? [];
        const filteredTasks = allTasks.filter((task) => {
          const matchesStatus =
            taskStatusFilter === "ALL" || task.status === taskStatusFilter;
          const q = taskSearchQuery.trim().toLowerCase();
          const matchesSearch =
            !q ||
            task.title.toLowerCase().includes(q) ||
            (task.feature ?? "").toLowerCase().includes(q) ||
            task.labels.some((lbl) => lbl.toLowerCase().includes(q));
          return matchesStatus && matchesSearch;
        });

        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-1.5 hover:text-foreground"
                >
                  <ArrowLeft className="size-3.5" />
                  All Projects
                </Link>
                {teamQuery.data && (
                  <>
                    <span>&middot;</span>
                    <Link
                      href={`/teams/${teamQuery.data.id}`}
                      className="hover:text-foreground hover:underline"
                    >
                      Team: {teamQuery.data.name}
                    </Link>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-bold tracking-tight">
                    {project.name}
                  </h1>
                  {isTeamManager ? (
                    <Select
                      value={project.status}
                      onValueChange={(val) => {
                        if (val) handleProjectStatusChange(val as ProjectStatus);
                      }}
                    >
                      <SelectTrigger size="sm" className="w-32 capitalize">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PROJECT_STATUSES.map((st) => (
                          <SelectItem key={st} value={st} className="capitalize">
                            {st}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge variant="secondary" className="capitalize">
                      {project.status}
                    </Badge>
                  )}
                </div>

                {canCreateTask && (
                  <Button size="sm" onClick={() => openNewTask()}>
                    <Plus className="size-4" />
                    New Task
                  </Button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Input
                className="max-w-xs"
                placeholder="Search title, feature, or label..."
                value={taskSearchQuery}
                onChange={(e) => dispatch(setTaskSearchQuery(e.target.value))}
              />
              <Select
                value={taskStatusFilter}
                onValueChange={(val) => {
                  if (val) dispatch(setTaskStatusFilter(val as TaskStatus | "ALL"));
                }}
              >
                <SelectTrigger className="w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FILTER_STATUSES.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st === "ALL" ? "All Statuses" : st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <QueryBoundary
              isLoading={tasksQuery.isLoading}
              isError={tasksQuery.isError}
              error={tasksQuery.error}
              data={filteredTasks}
              isEmpty={(items) => items.length === 0}
              emptyTitle="No matching tasks"
              emptyDescription="Create a task or adjust your status/search filters."
              onRetry={() => tasksQuery.refetch()}
            >
              {(tasks) => (
                <div className="space-y-3">
                  {tasks.map((task) => (
                    <Card key={task.id}>
                      <CardHeader className="pb-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/tasks/${task.id}`}
                                className="text-base font-semibold hover:underline"
                              >
                                {task.title}
                              </Link>
                              <Badge variant="outline">{task.status}</Badge>
                              <Badge
                                variant={
                                  task.priority === "URGENT" ||
                                  task.priority === "HIGH"
                                    ? "destructive"
                                    : "secondary"
                                }
                              >
                                {task.priority}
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
                                Subtask
                              </Button>
                            )}
                            <Link href={`/tasks/${task.id}`}>
                              <Button variant="outline" size="xs">
                                <MessageSquare className="size-3.5" />
                                Details
                              </Button>
                            </Link>
                            {isTeamManager && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() => openEditTask(task)}
                                  aria-label="Edit task"
                                >
                                  <Pencil className="size-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() => handleDeleteTask(task.id)}
                                  aria-label="Delete task"
                                >
                                  <Trash2 className="size-3.5 text-destructive" />
                                </Button>
                              </>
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
                          <div className="rounded-xl border bg-muted/20 p-3 space-y-2">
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
                                    href={`/tasks/${sub.id}`}
                                    className="truncate hover:underline"
                                  >
                                    {sub.title}
                                  </Link>
                                  <div className="flex shrink-0 items-center gap-2">
                                    <span className="text-xs text-muted-foreground">
                                      {sub.assignee?.fullName ?? "Unassigned"}
                                    </span>
                                    <Badge variant="outline" className="text-[11px]">
                                      {sub.status}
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
            </QueryBoundary>

            <TaskFormDialog
              open={dialogOpen}
              onOpenChange={setDialogOpen}
              teamId={project.teamId}
              projectId={project.id}
              team={teamQuery.data}
              editingTask={editingTask}
              parentTaskId={parentTaskId}
            />
          </div>
        );
      }}
    </QueryBoundary>
  );
}

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ProjectDetailContent params={params} />
    </Suspense>
  );
}
