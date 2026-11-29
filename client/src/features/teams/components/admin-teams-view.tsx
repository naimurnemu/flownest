"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Search, Settings, Users } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { APP_ROUTES } from "@/lib/constants/routes";
import { formatDate } from "@/lib/utils/format-date";
import { useMyTeams } from "../hooks/use-teams";

export function AdminTeamsView() {
  const teamsQuery = useMyTeams();
  const [searchQuery, setSearchQuery] = useState("");

  const teams = teamsQuery.data ?? [];
  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter(
      (team) =>
        team.name.toLowerCase().includes(q) ||
        (team.description ?? "").toLowerCase().includes(q) ||
        team.manager.fullName.toLowerCase().includes(q) ||
        team.manager.email.toLowerCase().includes(q),
    );
  }, [teams, searchQuery]);

  if (teamsQuery.isLoading) {
    return <LoadingState variant="table" count={6} />;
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teams or managers..."
            className="w-72 pl-9"
          />
        </div>

        <Link href={APP_ROUTES.teams.create}>
          <Button size="sm">
            <Plus className="size-4" />
            <span>New Team</span>
          </Button>
        </Link>
      </div>

      {filteredTeams.length === 0 ? (
        <EmptyState
          title="No teams found"
          description="Create a team or adjust your search query."
        />
      ) : (
        <div className="overflow-hidden rounded-3xl border bg-card shadow-xs">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead>Team</TableHead>
                <TableHead>Team Manager</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Projects</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTeams.map((team) => (
                <TableRow key={team.id}>
                  <TableCell>
                    <div>
                      <Link
                        href={APP_ROUTES.teams.detail(team.id)}
                        className="font-semibold hover:underline"
                      >
                        {team.name}
                      </Link>
                      {team.description && (
                        <p className="line-clamp-1 text-xs text-muted-foreground">
                          {team.description}
                        </p>
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="text-sm font-medium">
                      {team.manager.fullName}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {team.manager.email}
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge variant="secondary">
                      {(team._count.members ?? 0) + 1} total
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <Badge variant="outline">
                      {team._count.projects} projects
                    </Badge>
                  </TableCell>

                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(team.createdAt)}
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Link href={APP_ROUTES.teams.members(team.id)}>
                        <Button variant="ghost" size="xs">
                          <Users className="size-3.5" />
                          <span>Members</span>
                        </Button>
                      </Link>
                      <Link href={APP_ROUTES.teams.settings(team.id)}>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Team settings"
                        >
                          <Settings className="size-3.5" />
                        </Button>
                      </Link>
                      <Link href={APP_ROUTES.teams.detail(team.id)}>
                        <Button variant="outline" size="xs">
                          <span>Open</span>
                          <ArrowRight className="size-3" />
                        </Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
