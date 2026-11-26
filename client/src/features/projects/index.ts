export const PROJECTS_FEATURE_KEY = "projects" as const;

export type ProjectLifecycleStatus = "pending" | "active" | "completed";

export interface ProjectRecord {
  id: number;
  name: string;
  status: ProjectLifecycleStatus;
  teamId: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectInput {
  name: string;
  status: ProjectLifecycleStatus;
}

export interface UpdateProjectInput {
  name?: string;
  status?: ProjectLifecycleStatus;
}
