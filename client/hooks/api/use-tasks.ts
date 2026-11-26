"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import { queryKeys } from "./query-keys";
import type {
  CreateTaskPayload,
  TaskActivityItem,
  TaskCommentItem,
  TaskItem,
  UpdateTaskPayload,
} from "@/types/api";

export function useProjectTasksQuery(teamId: number, projectId: number) {
  return useQuery({
    queryKey: queryKeys.tasks.byProject(teamId, projectId),
    queryFn: () =>
      apiRequest<TaskItem[]>(`/teams/${teamId}/projects/${projectId}/tasks`),
    enabled: teamId > 0 && projectId > 0,
  });
}

export function useTaskQuery(taskId: number) {
  return useQuery({
    queryKey: queryKeys.tasks.detail(taskId),
    queryFn: () => apiRequest<TaskItem>(`/tasks/${taskId}`),
    enabled: Number.isFinite(taskId) && taskId > 0,
  });
}

export function useCreateTaskMutation(teamId: number, projectId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTaskPayload) =>
      apiRequest<TaskItem>(`/teams/${teamId}/projects/${projectId}/tasks`, {
        method: "POST",
        body: payload,
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.tasks.byProject(teamId, projectId),
      });
      if (variables.parentTaskId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.tasks.detail(variables.parentTaskId),
        });
      }
    },
  });
}

export function useUpdateTaskMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, payload }: { taskId: number; payload: UpdateTaskPayload }) =>
      apiRequest<TaskItem>(`/tasks/${taskId}`, {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.tasks.detail(variables.taskId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.tasks.activity(variables.taskId),
      });
    },
  });
}

export function useDeleteTaskMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (taskId: number) =>
      apiRequest<{ message: string }>(`/tasks/${taskId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
    },
  });
}

export function useTaskCommentsQuery(taskId: number) {
  return useQuery({
    queryKey: queryKeys.tasks.comments(taskId),
    queryFn: () => apiRequest<TaskCommentItem[]>(`/tasks/${taskId}/comments`),
    enabled: taskId > 0,
  });
}

export function useCreateCommentMutation(taskId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content: string) =>
      apiRequest<TaskCommentItem>(`/tasks/${taskId}/comments`, {
        method: "POST",
        body: { content },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.comments(taskId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.activity(taskId) });
    },
  });
}

export function useUpdateCommentMutation(taskId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ commentId, content }: { commentId: number; content: string }) =>
      apiRequest<TaskCommentItem>(`/comments/${commentId}`, {
        method: "PATCH",
        body: { content },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.comments(taskId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.activity(taskId) });
    },
  });
}

export function useDeleteCommentMutation(taskId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId: number) =>
      apiRequest<{ message: string }>(`/comments/${commentId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.comments(taskId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.activity(taskId) });
    },
  });
}

export function useTaskActivityQuery(taskId: number) {
  return useQuery({
    queryKey: queryKeys.tasks.activity(taskId),
    queryFn: () => apiRequest<TaskActivityItem[]>(`/tasks/${taskId}/activity`),
    enabled: taskId > 0,
  });
}
