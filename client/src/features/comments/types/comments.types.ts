import type { TaskCommentDto } from "@/types/api";

export type TaskCommentRecord = TaskCommentDto;

export interface CreateCommentPayload {
  content: string;
}

export interface UpdateCommentPayload {
  content: string;
}
