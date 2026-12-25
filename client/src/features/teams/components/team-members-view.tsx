"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Ban, Search, Send, UserMinus } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { UserAvatar } from "@/components/shared/user-avatar";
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
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import {
  useInviteTeamMember,
  useRevokeInvitation,
  useTeamInvitations,
} from "@/features/invitations/hooks/use-invitations";
import {
  inviteUserSchema,
  type InviteUserFormValues,
} from "@/features/invitations/schemas/invitations.schema";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { formatDate } from "@/lib/utils/format-date";
import type { InvitationStatus } from "@/types/common";
import {
  useLookupUser,
  useRemoveTeamMember,
  useTeamDetail,
} from "../hooks/use-teams";

const INVITE_STATUS_VARIANT: Record<
  InvitationStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  PENDING: "default",
  ACCEPTED: "secondary",
  REJECTED: "destructive",
  REVOKED: "outline",
  EXPIRED: "outline",
};

export function TeamMembersView({ teamId }: { teamId: number }) {
  const { data: user } = useCurrentUser();
  const { isAdmin, isManager } = usePermissions(user);

  const teamQuery = useTeamDetail(teamId);
  const isThisTeamManager =
    isAdmin ||
    Boolean(isManager && teamQuery.data && teamQuery.data.managerId === user?.id);

  const teamInvitationsQuery = useTeamInvitations(teamId, isThisTeamManager);
  const inviteMutation = useInviteTeamMember(teamId);
  const revokeMutation = useRevokeInvitation(teamId);
  const removeMemberMutation = useRemoveTeamMember();

  const [lookupEmail, setLookupEmail] = useState("");
  const [removingUserId, setRemovingUserId] = useState<number | null>(null);

  const lookupQuery = useLookupUser(lookupEmail, lookupEmail.length > 0);

  const form = useForm<InviteUserFormValues>({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: { email: "" },
  });

  if (teamQuery.isLoading) {
    return <LoadingState variant="detail" />;
  }

  if (teamQuery.isError || !teamQuery.data) {
    return (
      <ErrorState
        message={getApiErrorMessage(teamQuery.error)}
        isNoResponse={isNoResponseError(teamQuery.error)}
        onRetry={() => teamQuery.refetch()}
      />
    );
  }

  const team = teamQuery.data;
  const sentInvitations = teamInvitationsQuery.data ?? [];

  async function onInviteSubmit(values: InviteUserFormValues) {
    try {
      await inviteMutation.mutateAsync({ email: values.email });
      toast.success("Invitation sent successfully");
      form.reset();
      setLookupEmail("");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleRevokeInvitation(invitationId: number) {
    try {
      await revokeMutation.mutateAsync(invitationId);
      toast.success("Invitation revoked");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleConfirmRemove() {
    if (removingUserId === null) return;
    try {
      await removeMemberMutation.mutateAsync({
        teamId,
        userId: removingUserId,
      });
      toast.success("Team member removed");
      setRemovingUserId(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>
              Active Roster ({(team.members?.length ?? 0) + 1})
            </CardTitle>
            <CardDescription>
              Team manager and members collaborating inside {team.name}.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y">
            <div className="flex items-center justify-between py-3 first:pt-0">
              <div className="flex items-center gap-3">
                <UserAvatar
                  fullName={team.manager.fullName}
                  email={team.manager.email}
                  avatarUrl={team.manager.avatarUrl}
                />
                <div>
                  <p className="text-sm font-medium">{team.manager.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    {team.manager.email}
                  </p>
                </div>
              </div>
              <Badge variant="secondary">Team Manager</Badge>
            </div>

            {(team.members ?? []).map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between py-3 last:pb-0"
              >
                <div className="flex items-center gap-3">
                  <UserAvatar
                    fullName={member.user.fullName}
                    email={member.user.email}
                    avatarUrl={member.user.avatarUrl}
                  />
                  <div>
                    <p className="text-sm font-medium">
                      {member.user.fullName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {member.user.email} &middot; Joined{" "}
                      {formatDate(member.joinedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="outline">Member</Badge>
                  {isThisTeamManager && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setRemovingUserId(member.userId)}
                      aria-label="Remove team member"
                    >
                      <UserMinus className="size-3.5 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {isThisTeamManager && sentInvitations.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Sent Invitations ({sentInvitations.length})</CardTitle>
              <CardDescription>
                Track pending and historical invitations for {team.name}.
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y">
              {sentInvitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      fullName={inv.invitee?.fullName}
                      email={inv.invitee?.email}
                      avatarUrl={inv.invitee?.avatarUrl}
                      size="sm"
                    />
                    <div>
                      <p className="text-sm font-medium">
                        {inv.invitee?.fullName ?? "Invited User"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {inv.invitee?.email} &middot; Expires{" "}
                        {formatDate(inv.expiresAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge variant={INVITE_STATUS_VARIANT[inv.status]}>
                      {inv.status}
                    </Badge>
                    {inv.status === "PENDING" && (
                      <Button
                        variant="outline"
                        size="xs"
                        disabled={revokeMutation.isPending}
                        onClick={() => void handleRevokeInvitation(inv.id)}
                      >
                        <Ban className="size-3" />
                        <span>Revoke</span>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {isThisTeamManager && (
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Invite Registered User</CardTitle>
              <CardDescription>
                Verify an active user by exact email and send a 7-day invitation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <form
                onSubmit={form.handleSubmit(onInviteSubmit)}
                className="space-y-3"
                noValidate
              >
                <Input
                  type="email"
                  placeholder="developer@flownest.com"
                  aria-invalid={Boolean(form.formState.errors.email)}
                  {...form.register("email")}
                />
                {form.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.email.message}
                  </p>
                )}

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    disabled={lookupQuery.isFetching}
                    onClick={() => {
                      const currentEmail = form.getValues("email").trim();
                      if (currentEmail) setLookupEmail(currentEmail);
                    }}
                  >
                    <Search className="size-3.5" />
                    <span>Verify</span>
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    className="flex-1"
                    disabled={inviteMutation.isPending}
                  >
                    <Send className="size-3.5" />
                    <span>Invite</span>
                  </Button>
                </div>
              </form>

              {lookupQuery.data && (
                <div className="rounded-2xl bg-muted px-3 py-2 text-xs">
                  Verified:{" "}
                  <span className="font-semibold">
                    {lookupQuery.data.fullName}
                  </span>{" "}
                  ({lookupQuery.data.email})
                </div>
              )}

              {lookupQuery.isError && (
                <p className="text-xs text-destructive">
                  {getApiErrorMessage(lookupQuery.error)}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={removingUserId !== null}
        onOpenChange={(open) => {
          if (!open) setRemovingUserId(null);
        }}
        title="Remove team member?"
        description="This user will lose access to this team's projects and tasks."
        confirmLabel="Remove Member"
        isLoading={removeMemberMutation.isPending}
        onConfirm={handleConfirmRemove}
      />
    </div>
  );
}
