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
import { Textarea } from "@/components/ui/textarea";
import type { TeamDetail } from "@/features/teams/types/teams.types";
import { getApiErrorMessage } from "@/lib/api/api-error";
import {
  DEFAULT_BOARD_SECTIONS,
  formatTaskStatus,
  type TaskPriority,
  type TaskStatus,
} from "@/types/common";
import { useCreateTask, useUpdateTask } from "../hooks/use-tasks";
import { taskFormSchema, type TaskFormValues } from "../schemas/tasks.schema";
import type { TaskRecord } from "../types/tasks.types";

const PRIORITY_OPTIONS: TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamId: number;
  projectId: number;
  team?: TeamDetail;
  editingTask?: TaskRecord | null;
  parentTaskId?: number;
  defaultStatus?: string;
}

export function TaskFormDialog({
  open,
  onOpenChange,
  teamId,
  projectId,
  team,
  editingTask,
  parentTaskId,
  defaultStatus,
}: TaskFormDialogProps) {
  const createMutation = useCreateTask(teamId, projectId);
  const updateMutation = useUpdateTask();

  const statusOptions: string[] =
    team?.boardSections && team.boardSections.length > 0
      ? team.boardSections
      : [...DEFAULT_BOARD_SECTIONS];
  const defaultSection =
    defaultStatus && statusOptions.includes(defaultStatus)
      ? defaultStatus
      : (statusOptions[0] ?? "To Do");

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: "",
      description: "",
      feature: "",
      labelsInput: "",
      status: defaultSection,
      priority: "MEDIUM",
      assigneeValue: "unassigned",
    },
  });

  useEffect(() => {
    if (editingTask) {
      form.reset({
        title: editingTask.title,
        description: editingTask.description ?? "",
        feature: editingTask.feature ?? "",
        labelsInput: (editingTask.labels ?? []).join(", "),
        status: formatTaskStatus(editingTask.status),
        priority: editingTask.priority,
        assigneeValue: editingTask.assigneeId
          ? String(editingTask.assigneeId)
          : "unassigned",
      });
    } else {
      form.reset({
        title: "",
        description: "",
        feature: "",
        labelsInput: "",
        status: defaultSection,
        priority: "MEDIUM",
        assigneeValue: "unassigned",
      });
    }
  }, [editingTask, open, form, defaultSection]);

  const assignableUsers = team
    ? [
        team.manager,
        ...(team.members ?? [])
          .map((m) => m.user)
          .filter((u) => u.id !== team.manager.id),
      ]
    : [];

  async function onSubmit(values: TaskFormValues) {
    const labels = (values.labelsInput ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    try {
      if (editingTask) {
        await updateMutation.mutateAsync({
          taskId: editingTask.id,
          payload: {
            title: values.title,
            description: values.description || undefined,
            feature: values.feature || undefined,
            labels,
            status: values.status,
            priority: values.priority,
            assigneeId:
              values.assigneeValue === "unassigned"
                ? null
                : Number(values.assigneeValue),
          },
        });
        toast.success("Task updated");
      } else {
        await createMutation.mutateAsync({
          title: values.title,
          description: values.description || undefined,
          feature: values.feature || undefined,
          labels,
          status: values.status,
          priority: values.priority,
          assigneeId:
            values.assigneeValue === "unassigned"
              ? undefined
              : Number(values.assigneeValue),
          parentTaskId,
        });
        toast.success(parentTaskId ? "Subtask created" : "Task created");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;
  const currentStatus = form.watch("status");
  const currentPriority = form.watch("priority");
  const currentAssignee = form.watch("assigneeValue");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingTask
              ? "Edit Task"
              : parentTaskId
                ? "Create Subtask"
                : "Create Task"}
          </DialogTitle>
          <DialogDescription>
            Specify the task title, status, priority, and optional team assignee.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              placeholder="Finalize customer onboarding checklist"
              aria-invalid={Boolean(form.formState.errors.title)}
              {...form.register("title")}
            />
            {form.formState.errors.title && (
              <p className="text-xs text-destructive">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-description">Description</Label>
            <Textarea
              id="task-description"
              placeholder="Outline key deliverables and context for the assignee..."
              {...form.register("description")}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="task-feature">Feature / Area</Label>
              <Input
                id="task-feature"
                placeholder="Customer Onboarding"
                {...form.register("feature")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-labels">Labels (comma-separated)</Label>
              <Input
                id="task-labels"
                placeholder="design, onboarding"
                {...form.register("labelsInput")}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Section</Label>
              <Select
                value={currentStatus}
                onValueChange={(val) => {
                  if (val) form.setValue("status", val as TaskStatus);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{currentStatus}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {Array.from(
                    new Set(
                      currentStatus
                        ? [...statusOptions, currentStatus]
                        : statusOptions,
                    ),
                  ).map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select
                value={currentPriority}
                onValueChange={(val) => {
                  if (val) form.setValue("priority", val as TaskPriority);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{PRIORITY_LABELS[currentPriority]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {PRIORITY_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {PRIORITY_LABELS[opt]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Assignee</Label>
              <Select
                value={currentAssignee}
                onValueChange={(val) => {
                  if (val) form.setValue("assigneeValue", val);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {assignableUsers.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
                : editingTask
                  ? "Save Task"
                  : "Create Task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
