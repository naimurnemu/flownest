"use client";

import { useState } from "react";
import { CheckCheck, Circle } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { formatDateTime, formatRelativeTime } from "@/lib/utils/format-date";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "../hooks/use-notifications";

const NOTIFICATION_LABELS: Record<string, string> = {
  TEAM_INVITATION: "Team Invite",
  TEAM_INVITATION_ACCEPTED: "Invite Accepted",
  TEAM_INVITATION_REJECTED: "Invite Declined",
  TEAM_MEMBER_REMOVED: "Team Update",
};

export function NotificationsListView() {
  const [page, setPage] = useState(1);
  const limit = 20;

  const notificationsQuery = useNotifications(page, limit);
  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  if (notificationsQuery.isLoading) {
    return <LoadingState variant="table" count={5} />;
  }

  if (notificationsQuery.isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(notificationsQuery.error)}
        isNoResponse={isNoResponseError(notificationsQuery.error)}
        onRetry={() => notificationsQuery.refetch()}
      />
    );
  }

  const response = notificationsQuery.data;
  const items = response?.items ?? [];
  const meta = response?.pegination ?? response?.pagination;
  const unreadCount = response?.unreadCount ?? 0;

  async function handleMarkRead(notificationId: number) {
    try {
      await markReadMutation.mutateAsync(notificationId);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleMarkAllRead() {
    try {
      const res = await markAllMutation.mutateAsync();
      toast.success(`${res.updatedCount} notifications marked as read`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="You're all caught up"
        description="No notifications have arrived yet."
      />
    );
  }

  return (
    <div className="space-y-4">
      {unreadCount > 0 && (
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            disabled={markAllMutation.isPending}
            onClick={handleMarkAllRead}
          >
            <CheckCheck className="size-4" />
            <span>Mark all as read ({unreadCount})</span>
          </Button>
        </div>
      )}

      <div className="space-y-2.5">
        {items.map((item) => {
          const isUnread = !item.readAt;
          return (
            <Card
              key={item.id}
              className={
                isUnread ? "ring-1 ring-primary/40 bg-primary/[0.03]" : ""
              }
            >
              <CardContent className="flex items-start justify-between gap-4 p-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {isUnread && (
                      <Circle className="size-2.5 fill-primary text-primary" />
                    )}
                    <span className="text-sm font-semibold">{item.title}</span>
                    <Badge variant="outline" className="text-[11px]">
                      {NOTIFICATION_LABELS[item.type] ?? "Update"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{item.message}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatRelativeTime(item.createdAt)} &middot;{" "}
                    {formatDateTime(item.createdAt)}
                  </p>
                </div>

                {isUnread && (
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={markReadMutation.isPending}
                    onClick={() => handleMarkRead(item.id)}
                  >
                    Mark read
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-sm">
          <span className="text-muted-foreground">
            Page {meta.page} of {meta.totalPages} ({meta.total} total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
