"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  FolderKanban,
  ListTodo,
  Pencil,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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
import { ProjectFormDialog } from "@/features/projects/components/project-form-dialog";
import {
  useDeleteProject,
  useTeamProjects,
} from "@/features/projects/hooks/use-projects";
import type { ProjectRecord } from "@/features/projects/types/projects.types";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { APP_ROUTES } from "@/lib/constants/routes";
import { formatDate } from "@/lib/utils/format-date";
import { useTeamDetail } from "../hooks/use-teams";

export function TeamOverviewView({ teamId }: { teamId: number }) {
  const { data: user } = useCurrentUser();
  const { isAdmin, isManager } = usePermissions(user);

  const teamQuery = useTeamDetail(teamId);
  const projectsQuery = useTeamProjects(teamId);
  const deleteProjectMutation = useDeleteProject(teamId);

  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectRecord | null>(
    null,
  );
  const [deletingProject, setDeletingProject] = useState<ProjectRecord | null>(
    null,
  );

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
  const isThisTeamManager =
    isAdmin || (isManager && team.managerId === user?.id);
  const projects = projectsQuery.data ?? [];

  function openCreateProject() {
    setEditingProject(null);
    setProjectDialogOpen(true);
  }

  function openEditProject(project: ProjectRecord) {
    setEditingProject(project);
    setProjectDialogOpen(true);
  }

  async function handleConfirmDeleteProject() {
    if (!deletingProject) return;
    try {
      await deleteProjectMutation.mutateAsync(deletingProject.id);
      toast.success("Project deleted");
      setDeletingProject(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border bg-card p-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold">{team.name}</h2>
            <Badge variant={isThisTeamManager ? "default" : "outline"}>
              {isThisTeamManager ? "Manager" : "Member"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {team.description || "No description provided."}
          </p>
          <p className="text-xs text-muted-foreground">
            Lead: {team.manager.fullName} ({team.manager.email}) &middot;{" "}
            {(team.members?.length ?? 0) + 1} members
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href={APP_ROUTES.teams.members(team.id)}>
            <Button variant="outline" size="sm">
              <Users className="size-4" />
              <span>Manage Members</span>
            </Button>
          </Link>
          {isThisTeamManager && (
            <Button size="sm" onClick={openCreateProject}>
              <Plus className="size-4" />
              <span>New Project</span>
            </Button>
          )}
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">
            Team Projects ({projects.length})
          </h3>
        </div>

        {projectsQuery.isLoading ? (
          <LoadingState variant="cards" count={3} />
        ) : projects.length === 0 ? (
          <EmptyState
            title="No projects in this team yet"
            description={
              isThisTeamManager
                ? "Create your first project to organize tasks and subtasks."
                : "The team manager has not created any projects yet."
            }
            action={
              isThisTeamManager ? (
                <Button size="sm" onClick={openCreateProject}>
                  <Plus className="size-4" />
                  <span>Create Project</span>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <Card key={project.id} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <FolderKanban className="size-4 text-primary" />
                      <span>{project.name}</span>
                    </CardTitle>
                    <Badge
                      variant={
                        project.status === "completed"
                          ? "secondary"
                          : project.status === "active"
                            ? "default"
                            : "outline"
                      }
                      className="capitalize"
                    >
                      {project.status}
                    </Badge>
                  </div>
                  <CardDescription>
                    Created {formatDate(project.createdAt)}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex items-center justify-between border-t pt-3">
                  {isThisTeamManager ? (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => openEditProject(project)}
                        aria-label="Edit project"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setDeletingProject(project)}
                        aria-label="Delete project"
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-1.5">
                    <Link href={APP_ROUTES.projects.tasks(project.id)}>
                      <Button variant="ghost" size="xs">
                        <ListTodo className="size-3.5" />
                        <span>Tasks</span>
                      </Button>
                    </Link>
                    <Link href={APP_ROUTES.projects.detail(project.id)}>
                      <Button variant="outline" size="xs">
                        <span>Overview</span>
                        <ArrowRight className="size-3" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <ProjectFormDialog
        open={projectDialogOpen}
        onOpenChange={setProjectDialogOpen}
        teamId={teamId}
        editingProject={editingProject}
      />

      <ConfirmDialog
        open={deletingProject !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingProject(null);
        }}
        title={`Delete project "${deletingProject?.name ?? ""}"?`}
        description="All associated project configuration will be removed."
        confirmLabel="Delete Project"
        isLoading={deleteProjectMutation.isPending}
        onConfirm={handleConfirmDeleteProject}
      />
    </div>
  );
}
