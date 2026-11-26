"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FolderKanban,
  Search,
  Send,
  UserMinus,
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
import { DetailSkeleton } from "@/components/feedback/page-skeleton";
import { QueryBoundary } from "@/components/feedback/query-boundary";
import { useInviteUserMutation } from "@/hooks/api/use-invitations";
import {
  useLookupUserQuery,
  useRemoveTeamMemberMutation,
  useTeamQuery,
} from "@/hooks/api/use-teams";
import { useAppDispatch, useAppSelector } from "@/hooks/use-store";
import { getErrorMessage } from "@/lib/api-client";
import { isManagerUser } from "@/lib/permissions";
import { setSelectedTeamId } from "@/store/slices/ui-slice";

function TeamDetailContent({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId: rawTeamId } = use(params);
  const teamId = Number(rawTeamId);

  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const teamQuery = useTeamQuery(teamId);

  const inviteMutation = useInviteUserMutation(teamId);
  const removeMemberMutation = useRemoveTeamMemberMutation();

  const [inviteEmail, setInviteEmail] = useState("");
  const [submittedLookupEmail, setSubmittedLookupEmail] = useState("");
  const lookupQuery = useLookupUserQuery(
    submittedLookupEmail,
    submittedLookupEmail.length > 0,
  );

  const isThisTeamManager =
    Boolean(teamQuery.data && user && teamQuery.data.managerId === user.id) &&
    isManagerUser(user);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      await inviteMutation.mutateAsync({ email: inviteEmail.trim() });
      toast.success("Invitation sent");
      setInviteEmail("");
      setSubmittedLookupEmail("");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleRemoveMember(userId: number) {
    try {
      await removeMemberMutation.mutateAsync({ teamId, userId });
      toast.success("Member removed");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <QueryBoundary
      isLoading={teamQuery.isLoading}
      isError={teamQuery.isError}
      error={teamQuery.error}
      data={teamQuery.data}
      loadingFallback={<DetailSkeleton />}
      onRetry={() => teamQuery.refetch()}
    >
      {(team) => (
        <div className="space-y-8">
          <div className="space-y-2">
            <Link
              href="/teams"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              All Teams
            </Link>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl font-bold tracking-tight">{team.name}</h1>
                  {isThisTeamManager ? (
                    <Badge>Manager</Badge>
                  ) : (
                    <Badge variant="outline">Member</Badge>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {team.description || "No description"}
                </p>
              </div>

              <Link
                href="/projects"
                onClick={() => dispatch(setSelectedTeamId(team.id))}
              >
                <Button variant="outline" size="sm">
                  <FolderKanban className="size-4" />
                  View Team Projects ({team._count.projects})
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Team Roster ({team.members.length + 1})
                  </CardTitle>
                  <CardDescription>
                    Manager and active members collaborating in {team.name}.
                  </CardDescription>
                </CardHeader>
                <CardContent className="divide-y">
                  <div className="flex items-center justify-between py-3 first:pt-0">
                    <div>
                      <p className="text-sm font-medium">{team.manager.fullName}</p>
                      <p className="text-xs text-muted-foreground">
                        {team.manager.email}
                      </p>
                    </div>
                    <Badge variant="secondary">Team Manager</Badge>
                  </div>

                  {team.members.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between py-3 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {member.user.fullName}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {member.user.email}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">Member</Badge>
                        {isThisTeamManager && (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            disabled={removeMemberMutation.isPending}
                            onClick={() => handleRemoveMember(member.userId)}
                            aria-label="Remove member"
                          >
                            <UserMinus className="size-3.5 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {isThisTeamManager && (
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Invite Member</CardTitle>
                    <CardDescription>
                      Look up an active user by email and send a 7-day invitation.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <form onSubmit={handleInvite} className="space-y-2.5">
                      <Input
                        type="email"
                        placeholder="developer@company.com"
                        required
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                      />
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          disabled={!inviteEmail.trim() || lookupQuery.isFetching}
                          onClick={() => setSubmittedLookupEmail(inviteEmail.trim())}
                        >
                          <Search className="size-3.5" />
                          Verify Email
                        </Button>
                        <Button
                          type="submit"
                          size="sm"
                          className="flex-1"
                          disabled={inviteMutation.isPending}
                        >
                          <Send className="size-3.5" />
                          Invite
                        </Button>
                      </div>
                    </form>

                    {lookupQuery.data && (
                      <p className="rounded-xl bg-muted px-3 py-2 text-xs">
                        Found:{" "}
                        <span className="font-medium">
                          {lookupQuery.data.fullName}
                        </span>{" "}
                        ({lookupQuery.data.email})
                      </p>
                    )}
                    {lookupQuery.isError && (
                      <p className="text-xs text-destructive">
                        {getErrorMessage(lookupQuery.error)}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>
      )}
    </QueryBoundary>
  );
}

export default function TeamDetailPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <TeamDetailContent params={params} />
    </Suspense>
  );
}
