"use client";

import Link from "next/link";
import { ArrowRight, Plus, Settings, Users } from "lucide-react";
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
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { APP_ROUTES } from "@/lib/constants/routes";
import { formatDate } from "@/lib/utils/format-date";
import { useAppDispatch } from "@/store";
import { setActiveTeamId } from "@/store/slices/ui.slice";
import { useMyTeams } from "../hooks/use-teams";

export function TeamsListView() {
  const dispatch = useAppDispatch();
  const { data: user } = useCurrentUser();
  const { can, isManager } = usePermissions(user);
  const canCreateTeam = isManager && can(PERMISSIONS.TEAMS_CREATE);

  const teamsQuery = useMyTeams();

  if (teamsQuery.isLoading) {
    return <LoadingState variant="cards" count={3} />;
  }

  if (teamsQuery.isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(teamsQuery.error)}
        isNoResponse={isNoResponseError(teamsQuery.error)}
        onRetry={() => teamsQuery.refetch()}
      />
    );
  }

  const teams = teamsQuery.data ?? [];
  if (teams.length === 0) {
    return (
      <EmptyState
        title="No teams found"
        description={
          canCreateTeam
            ? "Create your first team to invite members and organize projects."
            : "Accept an invitation from a manager to join a team."
        }
        action={
          canCreateTeam ? (
            <Link href={APP_ROUTES.teams.create}>
              <Button size="sm">
                <Plus className="size-4" />
                <span>Create Team</span>
              </Button>
            </Link>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {teams.map((team) => {
        const isOwner = team.managerId === user?.id;
        return (
          <Card key={team.id} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base">{team.name}</CardTitle>
                <Badge variant={isOwner ? "default" : "outline"}>
                  {isOwner ? "Manager" : "Member"}
                </Badge>
              </div>
              <CardDescription className="line-clamp-2">
                {team.description || "No description provided."}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-3 pt-0">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Users className="size-3.5" />
                  {team._count.members ?? 0} members
                </span>
                <span>&middot;</span>
                <span>{team._count.projects} projects</span>
                <span>&middot;</span>
                <span>{formatDate(team.createdAt)}</span>
              </div>

              <div className="flex items-center justify-between border-t pt-3">
                <div className="flex items-center gap-1">
                  <Link
                    href={APP_ROUTES.teams.members(team.id)}
                    onClick={() => dispatch(setActiveTeamId(team.id))}
                  >
                    <Button variant="ghost" size="xs">
                      <Users className="size-3.5" />
                      <span>Members</span>
                    </Button>
                  </Link>
                  <Link
                    href={APP_ROUTES.teams.settings(team.id)}
                    onClick={() => dispatch(setActiveTeamId(team.id))}
                  >
                    <Button variant="ghost" size="icon-xs" aria-label="Team settings">
                      <Settings className="size-3.5" />
                    </Button>
                  </Link>
                </div>

                <Link
                  href={APP_ROUTES.teams.detail(team.id)}
                  onClick={() => dispatch(setActiveTeamId(team.id))}
                >
                  <Button variant="outline" size="xs">
                    <span>Overview</span>
                    <ArrowRight className="size-3" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
