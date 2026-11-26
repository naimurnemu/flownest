import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { TaskActivityRecord } from "../types/activity.types";

export const activityApi = {
  listByTask(taskId: number): Promise<TaskActivityRecord[]> {
    return apiClient.get<TaskActivityRecord[]>(
      API_ENDPOINTS.activity.byTask(taskId),
    );
  },
};
