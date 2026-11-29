import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  CreateProjectPayload,
  ProjectRecord,
  UpdateProjectPayload,
} from "../types/projects.types";

export const projectsApi = {
  listAll(): Promise<ProjectRecord[]> {
    return apiClient.get<ProjectRecord[]>(API_ENDPOINTS.projects.list);
  },

  listByTeam(teamId: number): Promise<ProjectRecord[]> {
    return apiClient.get<ProjectRecord[]>(API_ENDPOINTS.projects.byTeam(teamId));
  },

  getById(projectId: number): Promise<ProjectRecord> {
    return apiClient.get<ProjectRecord>(
      API_ENDPOINTS.projects.detail(projectId),
    );
  },

  create(
    teamId: number,
    payload: CreateProjectPayload,
  ): Promise<ProjectRecord> {
    return apiClient.post<ProjectRecord, CreateProjectPayload>(
      API_ENDPOINTS.projects.createForTeam(teamId),
      payload,
    );
  },

  update(
    projectId: number,
    payload: UpdateProjectPayload,
  ): Promise<ProjectRecord> {
    return apiClient.patch<ProjectRecord, UpdateProjectPayload>(
      API_ENDPOINTS.projects.update(projectId),
      payload,
    );
  },

  remove(projectId: number): Promise<{ message: string }> {
    return apiClient.delete<{ message: string }>(
      API_ENDPOINTS.projects.remove(projectId),
    );
  },
};
