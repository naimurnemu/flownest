export const TASKS_FEATURE_KEY = "tasks" as const;

export type TaskLifecycleStatus =
  | "TODO"
  | "IN_PROGRESS"
  | "REVIEW"
  | "DONE"
  | "CANCELLED";

export type TaskPriorityLevel = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface TaskUserSummary {
  id: number;
  fullName: string;
  email?: string;
}

export interface TaskRecord {
  id: number;
  title: string;
  description: string | null;
  feature: string | null;
  labels: string[];
  status: TaskLifecycleStatus;
  priority: TaskPriorityLevel;
  teamId: number;
  projectId: number;
  parentTaskId: number | null;
  assigneeId: number | null;
  creatorId: number;
  lastEditedById: number | null;
  createdAt: string;
  updatedAt: string;
  assignee?: TaskUserSummary | null;
  creator?: TaskUserSummary;
  lastEditedBy?: TaskUserSummary | null;
  parentTask?: { id: number; title: string } | null;
  subTasks?: TaskRecord[];
}
