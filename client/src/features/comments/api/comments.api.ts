import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  CreateCommentPayload,
  TaskCommentRecord,
  UpdateCommentPayload,
} from "../types/comments.types";

export const commentsApi = {
  listByTask(taskId: number): Promise<TaskCommentRecord[]> {
    return apiClient.get<TaskCommentRecord[]>(
      API_ENDPOINTS.comments.byTask(taskId),
    );
  },

  create(
    taskId: number,
    payload: CreateCommentPayload,
  ): Promise<TaskCommentRecord> {
    return apiClient.post<TaskCommentRecord, CreateCommentPayload>(
      API_ENDPOINTS.comments.createForTask(taskId),
      payload,
    );
  },

  update(
    commentId: number,
    payload: UpdateCommentPayload,
  ): Promise<TaskCommentRecord> {
    return apiClient.patch<TaskCommentRecord, UpdateCommentPayload>(
      API_ENDPOINTS.comments.update(commentId),
      payload,
    );
  },

  remove(commentId: number): Promise<{ message: string }> {
    return apiClient.delete<{ message: string }>(
      API_ENDPOINTS.comments.remove(commentId),
    );
  },
};
