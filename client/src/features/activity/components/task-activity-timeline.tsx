"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { formatDateTime } from "@/lib/utils/format-date";
import { useTaskActivity } from "../hooks/use-activity";

const ACTIVITY_LABELS: Record<string, string> = {
  TASK_CREATED: "created this task",
  TASK_UPDATED: "updated task details",
  COMMENT_ADDED: "left a comment",
  COMMENT_UPDATED: "edited a comment",
  COMMENT_DELETED: "removed a comment",
};

export function TaskActivityTimeline({ taskId }: { taskId: number }) {
  const activityQuery = useTaskActivity(taskId);

  if (activityQuery.isLoading) {
    return <LoadingState variant="feed" count={4} />;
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

  const activities = activityQuery.data ?? [];
  if (activities.length === 0) {
    return <EmptyState title="No activity recorded for this task yet" />;
  }

  return (
    <Card>
      <CardContent className="divide-y p-4">
        {activities.map((activity) => (
          <div
            key={activity.id}
            className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0"
          >
            <div className="flex items-center gap-2">
              <UserAvatar
                fullName={activity.actor.fullName}
                avatarUrl={activity.actor.avatarUrl}
                size="sm"
              />
              <span className="font-medium">{activity.actor.fullName}</span>
              <span className="text-muted-foreground">
                {ACTIVITY_LABELS[activity.type] ?? "updated this task"}
              </span>
            </div>
            <span className="text-xs text-muted-foreground">
              {formatDateTime(activity.createdAt)}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
