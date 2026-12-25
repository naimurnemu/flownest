import type { TaskActivityDto } from "@/types/api";

export type TaskActivityRecord = TaskActivityDto;

export type ActivityScope = "all" | "mine";

export interface WorkspaceActivityQuery {
  scope?: ActivityScope;
  teamId?: number;
  type?: string;
  limit?: number;
}
