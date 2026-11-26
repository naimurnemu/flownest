"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Check,
  KeyRound,
  Mail,
  Plus,
  Shield,
  UserCog,
  Users,
  X,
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
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import {
  useMyInvitations,
  useRespondInvitation,
} from "@/features/invitations/hooks/use-invitations";
import { useUnreadNotificationsCount } from "@/features/notifications/hooks/use-notifications";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { APP_ROUTES } from "@/lib/constants/routes";
import type { InvitationAction } from "@/types/common";
import { useMyTeams } from "../hooks/use-teams";
import { TeamsListView } from "./teams-list-view";

export function DashboardOverviewView() {
  const { data: user } = useCurrentUser();
  const { can, isManager } = usePermissions(user);

  const canReadTeams = can(PERMISSIONS.TEAMS_READ);
  const canReadUsers = can(PERMISSIONS.USERS_READ);
  const canManageRoles = can(PERMISSIONS.ROLES_MANAGE);
  const canCreateTeam = isManager && can(PERMISSIONS.TEAMS_CREATE);

  const teamsQuery = useMyTeams(canReadTeams);
  const invitationsQuery = useMyInvitations(canReadTeams);
  const unreadQuery = useUnreadNotificationsCount(canReadTeams);
  const respondMutation = useRespondInvitation();

  const pendingInvitations =
    invitationsQuery.data?.filter((inv) => inv.status === "PENDING") ?? [];

  async function handleRespond(invitationId: number, action: InvitationAction) {
    try {
      const res = await respondMutation.mutateAsync({ invitationId, action });
      toast.success(res.message);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className="space-y-8">
      {canReadTeams && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>My Teams</span>
                <Users className="size-4 text-muted-foreground" />
              </CardDescription>
              <CardTitle className="text-3xl">
                {teamsQuery.data?.length ?? 0}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link
                href={APP_ROUTES.teams.list}
                className="text-xs text-primary hover:underline"
              >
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
              <CardTitle className="text-3xl">
                {pendingInvitations.length}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link
                href={APP_ROUTES.invitations}
                className="text-xs text-primary hover:underline"
              >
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
              <Link
                href={APP_ROUTES.notifications}
                className="text-xs text-primary hover:underline"
              >
                Open notifications &rarr;
              </Link>
            </CardContent>
          </Card>
        </div>
      )}

      {(canReadUsers || canManageRoles) && (
        <div className="grid gap-4 sm:grid-cols-3">
          {canReadUsers && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <UserCog className="size-4 text-primary" />
                  <span>Users Directory</span>
                </CardTitle>
                <CardDescription>
                  Inspect accounts, assign roles, and toggle active status.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href={APP_ROUTES.admin.users}>
                  <Button variant="outline" size="sm">
                    <span>Manage Users</span>
                    <ArrowRight className="size-3.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {canManageRoles && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Shield className="size-4 text-primary" />
                    <span>Workspace Roles</span>
                  </CardTitle>
                  <CardDescription>
                    Create custom roles and tailor access for your organization.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link href={APP_ROUTES.admin.roles}>
                    <Button variant="outline" size="sm">
                      <span>Configure Roles</span>
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <KeyRound className="size-4 text-primary" />
                    <span>Access Overview</span>
                  </CardTitle>
                  <CardDescription>
                    See every workspace capability and which roles include it.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link href={APP_ROUTES.admin.permissions}>
                    <Button variant="outline" size="sm">
                      <span>View Access</span>
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}

      {pendingInvitations.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Pending Team Invitations</h2>
            <Badge>{pendingInvitations.length}</Badge>
          </div>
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
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {canReadTeams && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Your Teams</h2>
            <div className="flex items-center gap-2">
              {canCreateTeam && (
                <Link href={APP_ROUTES.teams.create}>
                  <Button size="sm">
                    <Plus className="size-4" />
                    <span>New Team</span>
                  </Button>
                </Link>
              )}
              <Link href={APP_ROUTES.teams.list}>
                <Button variant="outline" size="sm">
                  <span>All Teams</span>
                </Button>
              </Link>
            </div>
          </div>

          <TeamsListView />
        </section>
      )}
    </div>
  );
}
