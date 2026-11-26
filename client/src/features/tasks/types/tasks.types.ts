import type { TaskDto, TaskEditDto } from "@/types/api";
import type { TaskPriority, TaskStatus } from "@/types/common";

export type TaskRecord = TaskDto;
export type TaskEditRecord = TaskEditDto;

export interface CreateTaskPayload {
  title: string;
  description?: string;
  feature?: string;
  labels?: string[];
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: number;
  parentTaskId?: number;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  feature?: string;
  labels?: string[];
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: number | null;
}
