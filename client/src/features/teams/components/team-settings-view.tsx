"use client";

import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { formatDateTime } from "@/lib/utils/format-date";
import { useTeamDetail } from "../hooks/use-teams";

export function TeamSettingsView({ teamId }: { teamId: number }) {
  const { data: user } = useCurrentUser();
  const teamQuery = useTeamDetail(teamId);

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
  const isOwner = team.managerId === user?.id;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Team Metadata</CardTitle>
          <CardDescription>
            Core team configuration from <code>/api/v1/teams/:id</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Team ID</span>
            <span className="font-mono">{team.id}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Name</span>
            <span className="font-medium">{team.name}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Description</span>
            <span>{team.description || "None"}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Created</span>
            <span>{formatDateTime(team.createdAt)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Projects Count</span>
            <span>{team._count.projects}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ownership &amp; Access</CardTitle>
          <CardDescription>
            Team manager privileges and your membership role.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Team Manager</span>
            <span className="font-medium">{team.manager.fullName}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Manager Email</span>
            <span>{team.manager.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Your Access Level</span>
            <Badge variant={isOwner ? "default" : "outline"}>
              {isOwner ? "Team Manager (Full Control)" : "Team Member"}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
