"use client";

import { Check, X } from "lucide-react";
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
import { TableSkeleton } from "@/components/feedback/page-skeleton";
import { QueryBoundary } from "@/components/feedback/query-boundary";
import {
  useMyInvitationsQuery,
  useRespondInvitationMutation,
} from "@/hooks/api/use-invitations";
import { getErrorMessage } from "@/lib/api-client";
import type { InvitationStatus } from "@/types/api";

const STATUS_BADGE: Record<
  InvitationStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  PENDING: "default",
  ACCEPTED: "secondary",
  REJECTED: "destructive",
  REVOKED: "outline",
  EXPIRED: "outline",
};

export default function InvitationsPage() {
  const invitationsQuery = useMyInvitationsQuery();
  const respondMutation = useRespondInvitationMutation();

  async function handleRespond(id: number, action: "ACCEPT" | "REJECT") {
    try {
      const result = await respondMutation.mutateAsync({ id, action });
      toast.success(result.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Team Invitations</h1>
        <p className="text-sm text-muted-foreground">
          Review and respond to invitations sent to your account.
        </p>
      </div>

      <QueryBoundary
        isLoading={invitationsQuery.isLoading}
        isError={invitationsQuery.isError}
        error={invitationsQuery.error}
        data={invitationsQuery.data}
        loadingFallback={<TableSkeleton rows={4} />}
        isEmpty={(items) => items.length === 0}
        emptyTitle="No invitations found"
        emptyDescription="When a team manager invites your email address, it will appear here."
        onRetry={() => invitationsQuery.refetch()}
      >
        {(invitations) => (
          <div className="space-y-3">
            {invitations.map((inv) => (
              <Card key={inv.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base">{inv.team.name}</CardTitle>
                      <Badge variant={STATUS_BADGE[inv.status]}>{inv.status}</Badge>
                    </div>
                    <CardDescription>
                      Invited by <span className="font-medium text-foreground">{inv.inviter.fullName}</span> ({inv.inviter.email})
                    </CardDescription>
                  </div>

                  {inv.status === "PENDING" && (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        disabled={respondMutation.isPending}
                        onClick={() => handleRespond(inv.id, "ACCEPT")}
                      >
                        <Check className="size-3.5" />
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={respondMutation.isPending}
                        onClick={() => handleRespond(inv.id, "REJECT")}
                      >
                        <X className="size-3.5" />
                        Reject
                      </Button>
                    </div>
                  )}
                </CardHeader>
                <CardContent className="flex flex-wrap items-center gap-4 pt-0 text-xs text-muted-foreground">
                  {inv.team.description && <span>{inv.team.description}</span>}
                  <span>
                    Expires: {new Date(inv.expiresAt).toLocaleDateString()}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
