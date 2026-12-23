"use client";

import { useState, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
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
import { Input } from "@/components/ui/input";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { formatDateTime } from "@/lib/utils/format-date";
import { DEFAULT_BOARD_SECTIONS } from "@/types/common";
import { useTeamDetail, useUpdateTeamSections } from "../hooks/use-teams";

export function TeamSettingsView({ teamId }: { teamId: number }) {
  const { data: user } = useCurrentUser();
  const { isAdmin } = usePermissions(user);
  const teamQuery = useTeamDetail(teamId);
  const updateSectionsMutation = useUpdateTeamSections();
  const [newSection, setNewSection] = useState("");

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
  const canManageSections = isAdmin || isOwner;
  const sections =
    team.boardSections && team.boardSections.length > 0
      ? team.boardSections
      : [...DEFAULT_BOARD_SECTIONS];

  async function handleAddSection() {
    const trimmed = newSection.trim();
    if (!trimmed) return;
    if (sections.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      toast.error(`"${trimmed}" already exists`);
      return;
    }

    try {
      await updateSectionsMutation.mutateAsync({
        teamId: team.id,
        payload: { boardSections: [...sections, trimmed] },
      });
      setNewSection("");
      toast.success(`Added "${trimmed}" section`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleRemoveSection(target: string) {
    if (sections.length <= 1) {
      toast.error("At least one board section is required");
      return;
    }

    try {
      await updateSectionsMutation.mutateAsync({
        teamId: team.id,
        payload: {
          boardSections: sections.filter((s) => s !== target),
        },
      });
      toast.success(`Removed "${target}" section`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      void handleAddSection();
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Team Information</CardTitle>
            <CardDescription>
              General details and project count for this team.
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
              <Badge variant={isOwner || isAdmin ? "default" : "outline"}>
                {isOwner
                  ? "Team Manager (Full Control)"
                  : isAdmin
                    ? "Administrator"
                    : "Team Member"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Board Sections ({sections.length})</CardTitle>
          <CardDescription>
            Workflow columns shown on the Kanban board for all projects in{" "}
            {team.name}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {sections.map((section, idx) => (
              <span
                key={section}
                className="inline-flex items-center gap-1.5 rounded-full border bg-muted/35 px-3 py-1 text-xs font-medium"
              >
                <span className="text-muted-foreground">{idx + 1}.</span>
                <span>{section}</span>
                {canManageSections && sections.length > 1 && (
                  <button
                    type="button"
                    disabled={updateSectionsMutation.isPending}
                    onClick={() => void handleRemoveSection(section)}
                    className="ml-0.5 text-muted-foreground hover:text-destructive"
                    aria-label={`Remove ${section}`}
                  >
                    <X className="size-3" />
                  </button>
                )}
              </span>
            ))}
          </div>

          {canManageSections && (
            <div className="flex max-w-md items-center gap-2">
              <Input
                value={newSection}
                onChange={(e) => setNewSection(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Add another board section..."
              />
              <Button
                type="button"
                size="sm"
                disabled={
                  !newSection.trim() || updateSectionsMutation.isPending
                }
                onClick={() => void handleAddSection()}
              >
                <Plus className="size-4" />
                <span>Add</span>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
