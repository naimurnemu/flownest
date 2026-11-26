"use client";

import { useEffect, useState } from "react";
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
import { useCreateTaskMutation, useUpdateTaskMutation } from "@/hooks/api/use-tasks";
import { getErrorMessage } from "@/lib/api-client";
import type {
  TaskItem,
  TaskPriority,
  TaskStatus,
  TeamDetail,
} from "@/types/api";

const STATUS_OPTIONS: TaskStatus[] = [
  "TODO",
  "IN_PROGRESS",
  "REVIEW",
  "DONE",
  "CANCELLED",
];

const PRIORITY_OPTIONS: TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamId: number;
  projectId: number;
  team?: TeamDetail;
  editingTask?: TaskItem | null;
  parentTaskId?: number;
}

export function TaskFormDialog({
  open,
  onOpenChange,
  teamId,
  projectId,
  team,
  editingTask,
  parentTaskId,
}: TaskFormDialogProps) {
  const createMutation = useCreateTaskMutation(teamId, projectId);
  const updateMutation = useUpdateTaskMutation();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [feature, setFeature] = useState("");
  const [labelsInput, setLabelsInput] = useState("");
  const [status, setStatus] = useState<TaskStatus>("TODO");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [assigneeValue, setAssigneeValue] = useState<string>("unassigned");

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description ?? "");
      setFeature(editingTask.feature ?? "");
      setLabelsInput((editingTask.labels ?? []).join(", "));
      setStatus(editingTask.status);
      setPriority(editingTask.priority);
      setAssigneeValue(
        editingTask.assigneeId ? String(editingTask.assigneeId) : "unassigned",
      );
    } else {
      setTitle("");
      setDescription("");
      setFeature("");
      setLabelsInput("");
      setStatus("TODO");
      setPriority("MEDIUM");
      setAssigneeValue("unassigned");
    }
  }, [editingTask, open]);

  const assignableUsers = team
    ? [
        team.manager,
        ...team.members
          .map((m) => m.user)
          .filter((u) => u.id !== team.manager.id),
      ]
    : [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const labels = labelsInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    try {
      if (editingTask) {
        await updateMutation.mutateAsync({
          taskId: editingTask.id,
          payload: {
            title: title.trim(),
            description: description.trim() || undefined,
            feature: feature.trim() || undefined,
            labels,
            status,
            priority,
            assigneeId:
              assigneeValue === "unassigned" ? null : Number(assigneeValue),
          },
        });
        toast.success("Task updated");
      } else {
        await createMutation.mutateAsync({
          title: title.trim(),
          description: description.trim() || undefined,
          feature: feature.trim() || undefined,
          labels,
          status,
          priority,
          assigneeId:
            assigneeValue === "unassigned" ? undefined : Number(assigneeValue),
          parentTaskId,
        });
        toast.success(parentTaskId ? "Subtask created" : "Task created");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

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
            Fill out the task details, priority, and optional team assignee.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              required
              minLength={2}
              maxLength={150}
              placeholder="Implement JWT refresh flow"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-desc">Description</Label>
            <Textarea
              id="task-desc"
              placeholder="Acceptance criteria and context..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="task-feature">Feature / Area</Label>
              <Input
                id="task-feature"
                maxLength={100}
                placeholder="Authentication"
                value={feature}
                onChange={(e) => setFeature(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-labels">Labels (comma-separated)</Label>
              <Input
                id="task-labels"
                placeholder="backend, urgent"
                value={labelsInput}
                onChange={(e) => setLabelsInput(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={status}
                onValueChange={(val) => {
                  if (val) setStatus(val as TaskStatus);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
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
                value={priority}
                onValueChange={(val) => {
                  if (val) setPriority(val as TaskPriority);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITY_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Assignee</Label>
              <Select
                value={assigneeValue}
                onValueChange={(val) => {
                  if (val) setAssigneeValue(val);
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
