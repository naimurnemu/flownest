"use client";

import { useState } from "react";
import { CheckCheck, Circle } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TableSkeleton } from "@/components/feedback/page-skeleton";
import { QueryBoundary } from "@/components/feedback/query-boundary";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "@/hooks/api/use-notifications";
import { getErrorMessage } from "@/lib/api-client";

export default function NotificationsPage() {
  const [page, setPage] = useState(1);
  const limit = 20;

  const notificationsQuery = useNotificationsQuery(page, limit);
  const markReadMutation = useMarkNotificationReadMutation();
  const markAllMutation = useMarkAllNotificationsReadMutation();

  const meta =
    notificationsQuery.data?.pegination ?? notificationsQuery.data?.pagination;
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

  async function handleMarkRead(id: number) {
    try {
      await markReadMutation.mutateAsync(id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleMarkAllRead() {
    try {
      const res = await markAllMutation.mutateAsync();
      toast.success(`${res.updatedCount} notifications marked as read`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            Real-time updates for invitations and team membership changes.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            disabled={markAllMutation.isPending}
            onClick={handleMarkAllRead}
          >
            <CheckCheck className="size-4" />
            Mark all as read ({unreadCount})
          </Button>
        )}
      </div>

      <QueryBoundary
        isLoading={notificationsQuery.isLoading}
        isError={notificationsQuery.isError}
        error={notificationsQuery.error}
        data={notificationsQuery.data}
        loadingFallback={<TableSkeleton rows={5} />}
        isEmpty={(res) => res.items.length === 0}
        emptyTitle="You're all caught up"
        emptyDescription="No notifications have arrived yet."
        onRetry={() => notificationsQuery.refetch()}
      >
        {(res) => (
          <div className="space-y-4">
            <div className="space-y-2.5">
              {res.items.map((item) => {
                const isUnread = !item.readAt;
                return (
                  <Card
                    key={item.id}
                    className={isUnread ? "border-primary/40 bg-primary/[0.03]" : ""}
                  >
                    <CardContent className="flex items-start justify-between gap-4 p-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          {isUnread && (
                            <Circle className="size-2.5 fill-primary text-primary" />
                          )}
                          <span className="text-sm font-semibold">{item.title}</span>
                          <Badge variant="outline" className="text-[11px]">
                            {item.type}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{item.message}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(item.createdAt).toLocaleString()}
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
        )}
      </QueryBoundary>
    </div>
  );
}
