import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  ActivityScope,
  TaskActivityRecord,
  WorkspaceActivityQuery,
} from "../types/activity.types";

export const activityApi = {
  listGlobal(params?: WorkspaceActivityQuery): Promise<TaskActivityRecord[]> {
    return apiClient.get<TaskActivityRecord[]>(API_ENDPOINTS.activity.global, {
      params,
    });
  },

  listByTeam(
    teamId: number,
    scope?: ActivityScope,
  ): Promise<TaskActivityRecord[]> {
    return apiClient.get<TaskActivityRecord[]>(
      API_ENDPOINTS.activity.byTeam(teamId),
      {
        params: scope ? { scope } : undefined,
      },
    );
  },

  listByTask(taskId: number): Promise<TaskActivityRecord[]> {
    return apiClient.get<TaskActivityRecord[]>(
      API_ENDPOINTS.activity.byTask(taskId),
    );
  },
};
