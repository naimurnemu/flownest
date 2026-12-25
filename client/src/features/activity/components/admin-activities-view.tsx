"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { APP_ROUTES } from "@/lib/constants/routes";
import { formatDateTime } from "@/lib/utils/format-date";
import { useGlobalActivity } from "../hooks/use-activity";

const ACTIVITY_LABELS: Record<string, string> = {
  TASK_CREATED: "created task",
  TASK_UPDATED: "updated task",
  COMMENT_ADDED: "commented on",
  COMMENT_UPDATED: "edited a comment on",
  COMMENT_DELETED: "removed a comment on",
};

const ACTIVITY_BADGE: Record<string, string> = {
  TASK_CREATED: "Created",
  TASK_UPDATED: "Updated",
  COMMENT_ADDED: "Comment",
  COMMENT_UPDATED: "Comment Edit",
  COMMENT_DELETED: "Comment Removed",
};

export function AdminActivitiesView() {
  const activityQuery = useGlobalActivity();
  const [searchQuery, setSearchQuery] = useState("");

  const activities = activityQuery.data ?? [];

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activities;
    return activities.filter(
      (item) =>
        item.actor.fullName.toLowerCase().includes(q) ||
        (item.task?.title ?? "").toLowerCase().includes(q) ||
        (item.task?.project?.name ?? "").toLowerCase().includes(q) ||
        (item.task?.team?.name ?? "").toLowerCase().includes(q),
    );
  }, [activities, searchQuery]);

  if (activityQuery.isLoading) {
    return <LoadingState variant="feed" count={6} />;
  }

  if (activityQuery.isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(activityQuery.error)}
        isNoResponse={isNoResponseError(activityQuery.error)}
        onRetry={() => activityQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="relative w-fit">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search actor, task, project, or team..."
          className="w-80 pl-9"
        />
      </div>

      {filteredActivities.length === 0 ? (
        <EmptyState
          title="No workspace activities recorded"
          description="Task creations, updates, and comments across your teams will appear here."
        />
      ) : (
        <Card>
          <CardContent className="divide-y p-0">
            {filteredActivities.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar
                    fullName={item.actor.fullName}
                    avatarUrl={item.actor.avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm">
                      <span className="font-semibold">
                        {item.actor.fullName}
                      </span>{" "}
                      <span className="text-muted-foreground">
                        {ACTIVITY_LABELS[item.type] ?? "updated"}
                      </span>{" "}
                      {item.task ? (
                        <Link
                          href={APP_ROUTES.tasks.detail(item.task.id)}
                          className="font-medium text-primary hover:underline"
                        >
                          TASK-{item.task.taskNumber ?? item.task.id}:{" "}
                          {item.task.title}
                        </Link>
                      ) : (
                        <span>TASK-{item.taskId}</span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.task?.team?.name ? `${item.task.team.name}` : ""}
                      {item.task?.team?.name && item.task?.project?.name
                        ? " · "
                        : ""}
                      {item.task?.project?.name ? (
                        <Link
                          href={APP_ROUTES.projects.detail(item.task.project.id)}
                          className="hover:underline"
                        >
                          {item.task.project.name}
                        </Link>
                      ) : (
                        ""
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Badge variant="outline">
                    {ACTIVITY_BADGE[item.type] ?? "Activity"}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(item.createdAt)}
                  </span>
                  <Link href={APP_ROUTES.tasks.detail(item.taskId)}>
                    <Button variant="ghost" size="icon-xs" aria-label="View task">
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
