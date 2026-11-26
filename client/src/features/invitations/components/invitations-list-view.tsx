"use client";

import { Check, X } from "lucide-react";
import { toast } from "sonner";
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
  CardTitle,
} from "@/components/ui/card";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { formatDate } from "@/lib/utils/format-date";
import type { InvitationAction, InvitationStatus } from "@/types/common";
import {
  useMyInvitations,
  useRespondInvitation,
} from "../hooks/use-invitations";

const STATUS_VARIANT: Record<
  InvitationStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  PENDING: "default",
  ACCEPTED: "secondary",
  REJECTED: "destructive",
  REVOKED: "outline",
  EXPIRED: "outline",
};

const STATUS_LABELS: Record<InvitationStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  REJECTED: "Declined",
  REVOKED: "Revoked",
  EXPIRED: "Expired",
};

export function InvitationsListView() {
  const invitationsQuery = useMyInvitations();
  const respondMutation = useRespondInvitation();

  if (invitationsQuery.isLoading) {
    return <LoadingState variant="table" count={4} />;
  }

  if (invitationsQuery.isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(invitationsQuery.error)}
        isNoResponse={isNoResponseError(invitationsQuery.error)}
        onRetry={() => invitationsQuery.refetch()}
      />
    );
  }

  const invitations = invitationsQuery.data ?? [];
  if (invitations.length === 0) {
    return (
      <EmptyState
        title="No invitations found"
        description="When a team manager invites your email address, it will appear here."
      />
    );
  }

  async function handleRespond(invitationId: number, action: InvitationAction) {
    try {
      const res = await respondMutation.mutateAsync({ invitationId, action });
      toast.success(res.message);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className="space-y-3">
      {invitations.map((inv) => (
        <Card key={inv.id}>
          <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CardTitle className="text-base">{inv.team.name}</CardTitle>
                <Badge variant={STATUS_VARIANT[inv.status]}>
                  {STATUS_LABELS[inv.status] ?? inv.status}
                </Badge>
              </div>
              <CardDescription>
                Invited by{" "}
                <span className="font-medium text-foreground">
                  {inv.inviter.fullName}
                </span>{" "}
                ({inv.inviter.email})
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
                  <span>Accept</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={respondMutation.isPending}
                  onClick={() => handleRespond(inv.id, "REJECT")}
                >
                  <X className="size-3.5" />
                  <span>Decline</span>
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-4 pt-0 text-xs text-muted-foreground">
            {inv.team.description && <span>{inv.team.description}</span>}
            <span>Received: {formatDate(inv.createdAt)}</span>
            <span>Expires: {formatDate(inv.expiresAt)}</span>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
