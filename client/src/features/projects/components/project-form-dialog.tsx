"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { getApiErrorMessage } from "@/lib/api/api-error";
import type { ProjectStatus } from "@/types/common";
import { useCreateProject, useUpdateProject } from "../hooks/use-projects";
import {
  projectFormSchema,
  type ProjectFormValues,
} from "../schemas/projects.schema";
import type { ProjectRecord } from "../types/projects.types";

const PROJECT_STATUS_OPTIONS: ProjectStatus[] = [
  "pending",
  "active",
  "completed",
];

interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamId: number;
  editingProject?: ProjectRecord | null;
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  teamId,
  editingProject,
}: ProjectFormDialogProps) {
  const createMutation = useCreateProject(teamId);
  const updateMutation = useUpdateProject(teamId);

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: {
      name: "",
      status: "pending",
    },
  });

  useEffect(() => {
    if (editingProject) {
      form.reset({
        name: editingProject.name,
        status: editingProject.status,
      });
    } else {
      form.reset({
        name: "",
        status: "pending",
      });
    }
  }, [editingProject, open, form]);

  async function onSubmit(values: ProjectFormValues) {
    try {
      if (editingProject) {
        await updateMutation.mutateAsync({
          projectId: editingProject.id,
          payload: values,
        });
        toast.success("Project updated");
      } else {
        await createMutation.mutateAsync(values);
        toast.success("Project created");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;
  const currentStatus = form.watch("status");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editingProject ? "Update Project" : "Create Project"}
          </DialogTitle>
          <DialogDescription>
            Configure the project name and lifecycle status.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="project-name">Project name</Label>
            <Input
              id="project-name"
              placeholder="Q4 Mobile App Release"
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
            <Label>Lifecycle Status</Label>
            <Select
              value={currentStatus}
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

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Saving..."
                : editingProject
                  ? "Save Changes"
                  : "Create Project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
