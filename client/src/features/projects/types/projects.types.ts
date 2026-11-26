import type { ProjectDto } from "@/types/api";
import type { ProjectStatus } from "@/types/common";

export type ProjectRecord = ProjectDto;

export interface CreateProjectPayload {
  name: string;
  status: ProjectStatus;
}

export interface UpdateProjectPayload {
  name?: string;
  status?: ProjectStatus;
}
