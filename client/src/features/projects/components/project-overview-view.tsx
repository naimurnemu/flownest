"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, ListTodo } from "lucide-react";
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
import { useProjectTasks } from "@/features/tasks/hooks/use-tasks";
import { useTeamDetail } from "@/features/teams/hooks/use-teams";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { APP_ROUTES } from "@/lib/constants/routes";
import { formatDate } from "@/lib/utils/format-date";
import {
  formatTaskStatus,
  isCancelledTaskStatus,
  isCompletedTaskStatus,
} from "@/types/common";
import { useProjectDetail } from "../hooks/use-projects";

export function ProjectOverviewView({ projectId }: { projectId: number }) {
  const projectQuery = useProjectDetail(projectId);
  const teamId = projectQuery.data?.teamId ?? 0;

  const teamQuery = useTeamDetail(teamId);
  const tasksQuery = useProjectTasks(teamId, projectId);

  if (projectQuery.isLoading) {
    return <LoadingState variant="detail" />;
  }

  if (projectQuery.isError || !projectQuery.data) {
    return (
      <ErrorState
        message={getApiErrorMessage(projectQuery.error)}
        isNoResponse={isNoResponseError(projectQuery.error)}
        onRetry={() => projectQuery.refetch()}
      />
    );
  }

  const project = projectQuery.data;
  const tasks = tasksQuery.data ?? [];
  const teamSections = teamQuery.data?.boardSections;
  const doneCount = tasks.filter((t) =>
    isCompletedTaskStatus(t.status, teamSections),
  ).length;
  const inProgressCount = tasks.filter(
    (t) =>
      !isCancelledTaskStatus(t.status) &&
      !isCompletedTaskStatus(t.status, teamSections),
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border bg-card p-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold">{project.name}</h2>
            <Badge variant="secondary" className="capitalize">
              {project.status}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Team:{" "}
            {teamQuery.data ? (
              <Link
                href={APP_ROUTES.teams.detail(teamQuery.data.id)}
                className="font-medium text-primary hover:underline"
              >
                {teamQuery.data.name}
              </Link>
            ) : (
              `#${project.teamId}`
            )}{" "}
            &middot; Created {formatDate(project.createdAt)}
          </p>
        </div>

        <Link href={APP_ROUTES.projects.tasks(project.id)}>
          <Button size="sm">
            <ListTodo className="size-4" />
            <span>Open Tasks Workspace</span>
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Total Top-Level Tasks</span>
              <ListTodo className="size-4 text-muted-foreground" />
            </CardDescription>
            <CardTitle className="text-3xl">{tasks.length}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>In Progress / Review</span>
              <Clock className="size-4 text-muted-foreground" />
            </CardDescription>
            <CardTitle className="text-3xl">{inProgressCount}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Completed Tasks</span>
              <CheckCircle2 className="size-4 text-muted-foreground" />
            </CardDescription>
            <CardTitle className="text-3xl">{doneCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Recent Tasks</CardTitle>
            <CardDescription>
              Latest tasks created inside {project.name}.
            </CardDescription>
          </div>
          <Link href={APP_ROUTES.projects.tasks(project.id)}>
            <Button variant="ghost" size="xs">
              <span>View all</span>
              <ArrowRight className="size-3.5" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {tasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No tasks created in this project yet.
            </p>
          ) : (
            <div className="divide-y">
              {tasks.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                >
                  <div className="space-y-0.5">
                    <Link
                      href={APP_ROUTES.tasks.detail(task.id)}
                      className="text-sm font-medium hover:underline"
                    >
                      {task.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      Assignee: {task.assignee?.fullName ?? "Unassigned"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {formatTaskStatus(task.status)}
                    </Badge>
                    <Badge variant="secondary">{task.priority}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
