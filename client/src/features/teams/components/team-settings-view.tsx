"use client";

import { useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { APP_ROUTES } from "@/lib/constants/routes";
import { formatDateTime } from "@/lib/utils/format-date";
import { DEFAULT_BOARD_SECTIONS } from "@/types/common";
import {
  useDeleteTeam,
  useTeamDetail,
  useUpdateTeam,
  useUpdateTeamSections,
} from "../hooks/use-teams";

export function TeamSettingsView({ teamId }: { teamId: number }) {
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const { isAdmin } = usePermissions(user);
  const teamQuery = useTeamDetail(teamId);
  const updateTeamMutation = useUpdateTeam();
  const deleteTeamMutation = useDeleteTeam();
  const updateSectionsMutation = useUpdateTeamSections();

  const [newSection, setNewSection] = useState("");
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [descriptionDraft, setDescriptionDraft] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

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
  const canManageTeam = isAdmin || isOwner;
  const sections =
    team.boardSections && team.boardSections.length > 0
      ? team.boardSections
      : [...DEFAULT_BOARD_SECTIONS];

  const currentName = nameDraft ?? team.name;
  const currentDescription = descriptionDraft ?? (team.description ?? "");
  const hasDetailChanges =
    currentName.trim() !== team.name ||
    currentDescription.trim() !== (team.description ?? "");

  async function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = currentName.trim();
    if (trimmedName.length < 2) {
      toast.error("Team name must be at least 2 characters");
      return;
    }

    try {
      await updateTeamMutation.mutateAsync({
        teamId: team.id,
        payload: {
          name: trimmedName,
          description: currentDescription.trim() || null,
        },
      });
      setNameDraft(null);
      setDescriptionDraft(null);
      toast.success("Team details updated");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleConfirmDeleteTeam() {
    try {
      await deleteTeamMutation.mutateAsync(team.id);
      toast.success("Team deleted");
      router.push(APP_ROUTES.teams.list);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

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
              {canManageTeam
                ? "Update the team name and workspace description."
                : "General details and project count for this team."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {canManageTeam ? (
              <form onSubmit={handleSaveDetails} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="team-settings-name">Team name</Label>
                  <Input
                    id="team-settings-name"
                    value={currentName}
                    maxLength={100}
                    onChange={(e) => setNameDraft(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="team-settings-desc">Description</Label>
                  <Textarea
                    id="team-settings-desc"
                    rows={3}
                    maxLength={500}
                    placeholder="Describe this team's mission and scope..."
                    value={currentDescription}
                    onChange={(e) => setDescriptionDraft(e.target.value)}
                  />
                </div>
                <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
                  <span>
                    ID #{team.id} &middot; {team._count.projects} projects &middot; Created{" "}
                    {formatDateTime(team.createdAt)}
                  </span>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!hasDetailChanges || updateTeamMutation.isPending}
                  >
                    <Save className="size-3.5" />
                    <span>
                      {updateTeamMutation.isPending ? "Saving..." : "Save"}
                    </span>
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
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
              </div>
            )}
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
                {canManageTeam && sections.length > 1 && (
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

          {canManageTeam && (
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

      {canManageTeam && (
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
            <CardDescription>
              Deleting this team permanently removes all of its projects, tasks,
              memberships, and pending invitations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 className="size-4" />
              <span>Delete Team</span>
            </Button>
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={`Delete team "${team.name}"?`}
        description="This permanently deletes the team along with all projects and tasks inside it."
        confirmLabel="Delete Team"
        isLoading={deleteTeamMutation.isPending}
        onConfirm={handleConfirmDeleteTeam}
      />
    </div>
  );
}
