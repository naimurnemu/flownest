"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FolderKanban, Pencil, Plus, Trash2 } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/feedback/empty-state";
import { QueryBoundary } from "@/components/feedback/query-boundary";
import {
  useCreateProjectMutation,
  useDeleteProjectMutation,
  useTeamProjectsQuery,
  useUpdateProjectMutation,
} from "@/hooks/api/use-projects";
import { useMyTeamsQuery } from "@/hooks/api/use-teams";
import { useAppDispatch, useAppSelector } from "@/hooks/use-store";
import { getErrorMessage } from "@/lib/api-client";
import { hasPermission, isManagerUser } from "@/lib/permissions";
import { setSelectedTeamId } from "@/store/slices/ui-slice";
import type { ProjectItem, ProjectStatus } from "@/types/api";

const PROJECT_STATUSES: ProjectStatus[] = ["pending", "active", "completed"];

export default function ProjectsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const selectedTeamId = useAppSelector((state) => state.ui.selectedTeamId);

  const teamsQuery = useMyTeamsQuery(hasPermission(user, "teams:read"));
  const teams = teamsQuery.data ?? [];

  const activeTeam =
    teams.find((t) => t.id === selectedTeamId) ?? teams[0] ?? null;
  const activeTeamId = activeTeam?.id ?? 0;

  useEffect(() => {
    if (activeTeam && selectedTeamId !== activeTeam.id) {
      dispatch(setSelectedTeamId(activeTeam.id));
    }
  }, [activeTeam, selectedTeamId, dispatch]);

  const projectsQuery = useTeamProjectsQuery(activeTeamId);
  const createProjectMutation = useCreateProjectMutation(activeTeamId);
  const updateProjectMutation = useUpdateProjectMutation(activeTeamId);
  const deleteProjectMutation = useDeleteProjectMutation(activeTeamId);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [projectName, setProjectName] = useState("");
  const [projectStatus, setProjectStatus] = useState<ProjectStatus>("pending");

  const canManageSelectedTeamProjects =
    Boolean(activeTeam && user && activeTeam.managerId === user.id) &&
    isManagerUser(user);

  function openCreateProject() {
    setEditingProject(null);
    setProjectName("");
    setProjectStatus("pending");
    setModalOpen(true);
  }

  function openEditProject(project: ProjectItem) {
    setEditingProject(project);
    setProjectName(project.name);
    setProjectStatus(project.status);
    setModalOpen(true);
  }

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingProject) {
        await updateProjectMutation.mutateAsync({
          projectId: editingProject.id,
          payload: { name: projectName.trim(), status: projectStatus },
        });
        toast.success("Project updated");
      } else {
        await createProjectMutation.mutateAsync({
          name: projectName.trim(),
          status: projectStatus,
        });
        toast.success("Project created");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDeleteProject(projectId: number) {
    try {
      await deleteProjectMutation.mutateAsync(projectId);
      toast.success("Project deleted");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="text-sm text-muted-foreground">
            Browse projects by team and manage project tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {teams.length > 0 && (
            <Select
              value={activeTeam ? String(activeTeam.id) : ""}
              onValueChange={(val) => {
                if (val) dispatch(setSelectedTeamId(Number(val)));
              }}
            >
              <SelectTrigger className="w-52">
                <SelectValue placeholder="Select team" />
              </SelectTrigger>
              <SelectContent>
                {teams.map((t) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {canManageSelectedTeamProjects && (
            <Button size="sm" onClick={openCreateProject}>
              <Plus className="size-4" />
              New Project
            </Button>
          )}
        </div>
      </div>

      <QueryBoundary
        isLoading={teamsQuery.isLoading}
        isError={teamsQuery.isError}
        error={teamsQuery.error}
        data={teamsQuery.data}
        isEmpty={(items) => items.length === 0}
        emptyTitle="Join or create a team first"
        emptyDescription="Projects belong to a team. Once you belong to a team, its projects will appear here."
        emptyAction={
          <Link href="/teams">
            <Button variant="outline" size="sm">
              Go to Teams
            </Button>
          </Link>
        }
        onRetry={() => teamsQuery.refetch()}
      >
        {() =>
          activeTeam ? (
            <QueryBoundary
              isLoading={projectsQuery.isLoading}
              isError={projectsQuery.isError}
              error={projectsQuery.error}
              data={projectsQuery.data}
              isEmpty={(items) => items.length === 0}
              emptyTitle={`No projects in ${activeTeam.name}`}
              emptyDescription={
                canManageSelectedTeamProjects
                  ? "Create the first project for this team to start tracking tasks."
                  : "The team manager has not created any projects in this team yet."
              }
              emptyAction={
                canManageSelectedTeamProjects ? (
                  <Button size="sm" onClick={openCreateProject}>
                    <Plus className="size-4" />
                    Create Project
                  </Button>
                ) : undefined
              }
              onRetry={() => projectsQuery.refetch()}
            >
              {(projects) => (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {projects.map((project) => (
                    <Card key={project.id} className="flex flex-col justify-between">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <CardTitle className="flex items-center gap-2 text-base">
                              <FolderKanban className="size-4 text-primary" />
                              {project.name}
                            </CardTitle>
                            <CardDescription>
                              Team: {activeTeam.name} &middot;{" "}
                              {new Date(project.createdAt).toLocaleDateString()}
                            </CardDescription>
                          </div>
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
                      </CardHeader>

                      <CardContent className="flex items-center justify-between border-t pt-3">
                        {canManageSelectedTeamProjects ? (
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
                              onClick={() => handleDeleteProject(project.id)}
                              aria-label="Delete project"
                            >
                              <Trash2 className="size-3.5 text-destructive" />
                            </Button>
                          </div>
                        ) : (
                          <span />
                        )}

                        <Link href={`/projects/${project.id}`}>
                          <Button variant="outline" size="xs">
                            Open Project
                            <ArrowRight className="size-3" />
                          </Button>
                        </Link>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </QueryBoundary>
          ) : (
            <EmptyState title="Select a team to view projects" />
          )
        }
      </QueryBoundary>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingProject ? "Update project" : "Create project"}
            </DialogTitle>
            <DialogDescription>
              {activeTeam
                ? `Team: ${activeTeam.name}`
                : "Configure project details."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveProject} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="project-name">Project name</Label>
              <Input
                id="project-name"
                required
                maxLength={100}
                placeholder="Q4 Mobile App Release"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={projectStatus}
                onValueChange={(val) => {
                  if (val) setProjectStatus(val as ProjectStatus);
                }}
              >
                <SelectTrigger className="w-full capitalize">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROJECT_STATUSES.map((st) => (
                    <SelectItem key={st} value={st} className="capitalize">
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createProjectMutation.isPending ||
                  updateProjectMutation.isPending
                }
              >
                {editingProject ? "Save Changes" : "Create Project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
