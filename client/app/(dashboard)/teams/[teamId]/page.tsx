"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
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
import { DetailSkeleton } from "@/components/feedback/page-skeleton";
import { QueryBoundary } from "@/components/feedback/query-boundary";
import { useInviteUserMutation } from "@/hooks/api/use-invitations";
import {
  useCreateProjectMutation,
  useDeleteProjectMutation,
  useTeamProjectsQuery,
  useUpdateProjectMutation,
} from "@/hooks/api/use-projects";
import {
  useLookupUserQuery,
  useRemoveTeamMemberMutation,
  useTeamQuery,
} from "@/hooks/api/use-teams";
import { useAppSelector } from "@/hooks/use-store";
import { getErrorMessage } from "@/lib/api-client";
import { isManagerUser } from "@/lib/permissions";
import type { ProjectItem, ProjectStatus } from "@/types/api";

const PROJECT_STATUSES: ProjectStatus[] = ["pending", "active", "completed"];

function TeamDetailContent({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId: rawTeamId } = use(params);
  const teamId = Number(rawTeamId);

  const user = useAppSelector((state) => state.auth.user);
  const teamQuery = useTeamQuery(teamId);
  const projectsQuery = useTeamProjectsQuery(teamId);

  const inviteMutation = useInviteUserMutation(teamId);
  const removeMemberMutation = useRemoveTeamMemberMutation();
  const createProjectMutation = useCreateProjectMutation(teamId);
  const updateProjectMutation = useUpdateProjectMutation(teamId);
  const deleteProjectMutation = useDeleteProjectMutation(teamId);

  const [inviteEmail, setInviteEmail] = useState("");
  const [submittedLookupEmail, setSubmittedLookupEmail] = useState("");
  const lookupQuery = useLookupUserQuery(
    submittedLookupEmail,
    submittedLookupEmail.length > 0,
  );

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [projectName, setProjectName] = useState("");
  const [projectStatus, setProjectStatus] = useState<ProjectStatus>("pending");

  const isThisTeamManager =
    Boolean(teamQuery.data && user && teamQuery.data.managerId === user.id) &&
    isManagerUser(user);

  function openCreateProject() {
    setEditingProject(null);
    setProjectName("");
    setProjectStatus("pending");
    setProjectModalOpen(true);
  }

  function openEditProject(project: ProjectItem) {
    setEditingProject(project);
    setProjectName(project.name);
    setProjectStatus(project.status);
    setProjectModalOpen(true);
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
      setProjectModalOpen(false);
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
                <h1 className="text-2xl font-bold tracking-tight">{team.name}</h1>
                <p className="text-sm text-muted-foreground">
                  {team.description || "No description"}
                </p>
              </div>
              {isThisTeamManager && (
                <Button size="sm" onClick={openCreateProject}>
                  <Plus className="size-4" />
                  New Project
                </Button>
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <h2 className="text-lg font-semibold">Projects</h2>
              <QueryBoundary
                isLoading={projectsQuery.isLoading}
                isError={projectsQuery.isError}
                error={projectsQuery.error}
                data={projectsQuery.data}
                isEmpty={(items) => items.length === 0}
                emptyTitle="No projects in this team"
                emptyDescription={
                  isThisTeamManager
                    ? "Create a project to start adding tasks and subtasks."
                    : "The team manager has not created any projects yet."
                }
                onRetry={() => projectsQuery.refetch()}
              >
                {(projects) => (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {projects.map((project) => (
                      <Card key={project.id} className="flex flex-col justify-between">
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between gap-2">
                            <CardTitle className="text-base">{project.name}</CardTitle>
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
                            Created {new Date(project.createdAt).toLocaleDateString()}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between pt-0">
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
                                onClick={() => handleDeleteProject(project.id)}
                                aria-label="Delete project"
                              >
                                <Trash2 className="size-3.5 text-destructive" />
                              </Button>
                            </div>
                          ) : (
                            <span />
                          )}
                          <Link href={`/teams/${team.id}/projects/${project.id}`}>
                            <Button variant="outline" size="xs">
                              Open Tasks
                              <ArrowRight className="size-3" />
                            </Button>
                          </Link>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </QueryBoundary>
            </div>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Team Members</CardTitle>
                  <CardDescription>
                    Manager: {team.manager.fullName} ({team.manager.email})
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {team.members.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No additional members have joined yet.
                    </p>
                  ) : (
                    <div className="divide-y">
                      {team.members.map((member) => (
                        <div
                          key={member.id}
                          className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {member.user.fullName}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {member.user.email}
                            </p>
                          </div>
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
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {isThisTeamManager && (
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
                        Found: <span className="font-medium">{lookupQuery.data.fullName}</span> ({lookupQuery.data.email})
                      </p>
                    )}
                    {lookupQuery.isError && (
                      <p className="text-xs text-destructive">
                        {getErrorMessage(lookupQuery.error)}
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          <Dialog open={projectModalOpen} onOpenChange={setProjectModalOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingProject ? "Update project" : "Create project"}
                </DialogTitle>
                <DialogDescription>
                  Configure the project name and lifecycle status.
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
                    onClick={() => setProjectModalOpen(false)}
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
