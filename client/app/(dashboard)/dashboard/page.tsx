"use client";

import Link from "next/link";
import { ArrowRight, Bell, FolderKanban, Mail, Shield, Users } from "lucide-react";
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
import { QueryBoundary } from "@/components/feedback/query-boundary";
import {
  useMyInvitationsQuery,
  useRespondInvitationMutation,
} from "@/hooks/api/use-invitations";
import { useUnreadCountQuery } from "@/hooks/api/use-notifications";
import { useMyTeamsQuery } from "@/hooks/api/use-teams";
import { useAppSelector } from "@/hooks/use-store";
import { getErrorMessage } from "@/lib/api-client";
import { hasPermission } from "@/lib/permissions";

export default function DashboardPage() {
  const user = useAppSelector((state) => state.auth.user);
  const canReadTeams = hasPermission(user, "teams:read");
  const canReadUsers = hasPermission(user, "users:read");
  const canManageRoles = hasPermission(user, "roles:manage");

  const teamsQuery = useMyTeamsQuery(canReadTeams);
  const invitationsQuery = useMyInvitationsQuery(canReadTeams);
  const unreadQuery = useUnreadCountQuery(canReadTeams);
  const respondMutation = useRespondInvitationMutation();

  const pendingInvitations =
    invitationsQuery.data?.filter((inv) => inv.status === "PENDING") ?? [];

  async function handleRespond(id: number, action: "ACCEPT" | "REJECT") {
    try {
      const res = await respondMutation.mutateAsync({ id, action });
      toast.success(res.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome back{user ? `, ${user.fullName}` : ""}
        </h1>
        <p className="text-sm text-muted-foreground">
          Here is a snapshot of your teams, invitations, and workspace activity.
        </p>
      </div>

      {canReadTeams && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>My Teams</span>
                <FolderKanban className="size-4 text-muted-foreground" />
              </CardDescription>
              <CardTitle className="text-3xl">
                {teamsQuery.data?.length ?? 0}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link href="/teams" className="text-xs text-primary hover:underline">
                View all teams &rarr;
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>Pending Invitations</span>
                <Mail className="size-4 text-muted-foreground" />
              </CardDescription>
              <CardTitle className="text-3xl">{pendingInvitations.length}</CardTitle>
            </CardHeader>
            <CardContent>
              <Link href="/invitations" className="text-xs text-primary hover:underline">
                Manage invitations &rarr;
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>Unread Notifications</span>
                <Bell className="size-4 text-muted-foreground" />
              </CardDescription>
              <CardTitle className="text-3xl">
                {unreadQuery.data?.unreadCount ?? 0}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link href="/notifications" className="text-xs text-primary hover:underline">
                Open inbox &rarr;
              </Link>
            </CardContent>
          </Card>
        </div>
      )}

      {(canReadUsers || canManageRoles) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {canReadUsers && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="size-4 text-primary" />
                  User Directory &amp; Role Assignment
                </CardTitle>
                <CardDescription>
                  Inspect registered users, update account status, and assign roles.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/admin/users">
                  <Button variant="outline" size="sm">
                    Manage Users
                    <ArrowRight className="size-3.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
          {canManageRoles && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Shield className="size-4 text-primary" />
                  Roles &amp; Permissions
                </CardTitle>
                <CardDescription>
                  Create custom roles and configure permission matrices.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/admin/roles">
                  <Button variant="outline" size="sm">
                    Configure Roles
                    <ArrowRight className="size-3.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {pendingInvitations.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Pending Team Invitations</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {pendingInvitations.map((inv) => (
              <Card key={inv.id}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{inv.team.name}</CardTitle>
                  <CardDescription>
                    Invited by {inv.inviter.fullName} ({inv.inviter.email})
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center gap-2">
                  <Button
                    size="sm"
                    disabled={respondMutation.isPending}
                    onClick={() => handleRespond(inv.id, "ACCEPT")}
                  >
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={respondMutation.isPending}
                    onClick={() => handleRespond(inv.id, "REJECT")}
                  >
                    Decline
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {canReadTeams && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Your Teams</h2>
            <div className="flex items-center gap-2">
              <Link href="/projects">
                <Button variant="ghost" size="sm">
                  Projects
                </Button>
              </Link>
              <Link href="/teams">
                <Button variant="outline" size="sm">
                  Teams
                </Button>
              </Link>
            </div>
          </div>

          <QueryBoundary
            isLoading={teamsQuery.isLoading}
            isError={teamsQuery.isError}
            error={teamsQuery.error}
            data={teamsQuery.data}
            isEmpty={(items) => items.length === 0}
            emptyTitle="You are not part of any team yet"
            emptyDescription="Create a team (if you are a manager) or accept a team invitation."
            onRetry={() => teamsQuery.refetch()}
          >
            {(teams) => (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {teams.map((team) => (
                  <Card key={team.id} className="flex flex-col justify-between">
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base">{team.name}</CardTitle>
                        {team.managerId === user?.id && (
                          <Badge variant="secondary">Manager</Badge>
                        )}
                      </div>
                      <CardDescription className="line-clamp-2">
                        {team.description || "No description provided."}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center justify-between pt-0 text-xs text-muted-foreground">
                      <span>
                        {team._count.members} members &middot; {team._count.projects} projects
                      </span>
                      <Link href={`/teams/${team.id}`}>
                        <Button variant="ghost" size="xs">
                          Open
                          <ArrowRight className="size-3.5" />
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </QueryBoundary>
        </section>
      )}
    </div>
  );
}
