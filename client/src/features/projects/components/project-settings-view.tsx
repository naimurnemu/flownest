"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { useTeamDetail } from "@/features/teams/hooks/use-teams";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { APP_ROUTES } from "@/lib/constants/routes";
import type { ProjectStatus } from "@/types/common";
import {
  useDeleteProject,
  useProjectDetail,
  useUpdateProject,
} from "../hooks/use-projects";
import {
  projectFormSchema,
  type ProjectFormValues,
} from "../schemas/projects.schema";

const PROJECT_STATUS_OPTIONS: ProjectStatus[] = [
  "pending",
  "active",
  "completed",
];

export function ProjectSettingsView({ projectId }: { projectId: number }) {
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const { isAdmin, isManager } = usePermissions(user);

  const projectQuery = useProjectDetail(projectId);
  const teamId = projectQuery.data?.teamId ?? 0;
  const teamQuery = useTeamDetail(teamId);

  const updateMutation = useUpdateProject(teamId);
  const deleteMutation = useDeleteProject(teamId);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: {
      name: "",
      status: "pending",
    },
  });

  useEffect(() => {
    if (projectQuery.data) {
      form.reset({
        name: projectQuery.data.name,
        status: projectQuery.data.status,
      });
    }
  }, [projectQuery.data, form]);

  if (projectQuery.isLoading) {
    return <LoadingState variant="detail" />;
  }

  if (projectQuery.isError || !projectQuery.data) {
    return (
      <ErrorState
        message={getApiErrorMessage(projectQuery.error)}
        isNoResponse={isNoResponseError(projectQuery.error)}
        onRetry={() => projectQuery.refetch()}
      />
    );
  }

  const project = projectQuery.data;
  const canManage =
    isAdmin ||
    (isManager && Boolean(teamQuery.data && teamQuery.data.managerId === user?.id));

  async function onSubmit(values: ProjectFormValues) {
    try {
      await updateMutation.mutateAsync({
        projectId,
        payload: values,
      });
      toast.success("Project settings updated");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleConfirmDelete() {
    try {
      await deleteMutation.mutateAsync(projectId);
      toast.success("Project deleted");
      router.push(APP_ROUTES.teams.detail(project.teamId));
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  const currentStatus = form.watch("status");

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>General Project Configuration</CardTitle>
          <CardDescription>
            {canManage
              ? "Update the project name and lifecycle status."
              : "Only the owning team manager can modify project settings."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="max-w-lg space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="settings-project-name">Project name</Label>
              <Input
                id="settings-project-name"
                disabled={!canManage}
                aria-invalid={Boolean(form.formState.errors.name)}
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={currentStatus}
                disabled={!canManage}
                onValueChange={(val) => {
                  if (val) {
                    form.setValue("status", val as ProjectStatus, {
                      shouldValidate: true,
                    });
                  }
                }}
              >
                <SelectTrigger className="w-full capitalize">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROJECT_STATUS_OPTIONS.map((st) => (
                    <SelectItem key={st} value={st} className="capitalize">
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {canManage && (
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      {canManage && (
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
            <CardDescription>
              Deleting a project permanently removes it from the team workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 className="size-4" />
              <span>Delete Project</span>
            </Button>
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={`Delete project "${project.name}"?`}
        description="This action cannot be undone."
        confirmLabel="Delete Project"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
