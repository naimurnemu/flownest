import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  CreateTaskPayload,
  TaskRecord,
  UpdateTaskPayload,
} from "../types/tasks.types";

export const tasksApi = {
  listByProject(teamId: number, projectId: number): Promise<TaskRecord[]> {
    return apiClient.get<TaskRecord[]>(
      API_ENDPOINTS.tasks.byProject(teamId, projectId),
    );
  },

  getById(taskId: number): Promise<TaskRecord> {
    return apiClient.get<TaskRecord>(API_ENDPOINTS.tasks.detail(taskId));
  },

  create(
    teamId: number,
    projectId: number,
    payload: CreateTaskPayload,
  ): Promise<TaskRecord> {
    return apiClient.post<TaskRecord, CreateTaskPayload>(
      API_ENDPOINTS.tasks.createForProject(teamId, projectId),
      payload,
    );
  },

  update(taskId: number, payload: UpdateTaskPayload): Promise<TaskRecord> {
    return apiClient.patch<TaskRecord, UpdateTaskPayload>(
      API_ENDPOINTS.tasks.update(taskId),
      payload,
    );
  },

  remove(taskId: number): Promise<{ message: string }> {
    return apiClient.delete<{ message: string }>(
      API_ENDPOINTS.tasks.remove(taskId),
    );
  },
};
