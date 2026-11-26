"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants/query-keys";
import { commentsApi } from "../api/comments.api";

export function useTaskComments(taskId: number) {
  return useQuery({
    queryKey: QUERY_KEYS.comments.byTask(taskId),
    queryFn: () => commentsApi.listByTask(taskId),
    enabled: Number.isFinite(taskId) && taskId > 0,
  });
}

export function useCreateComment(taskId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content: string) => commentsApi.create(taskId, { content }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.comments.byTask(taskId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.activity.byTask(taskId),
      });
    },
  });
}

export function useUpdateComment(taskId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      commentId,
      content,
    }: {
      commentId: number;
      content: string;
    }) => commentsApi.update(commentId, { content }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.comments.byTask(taskId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.activity.byTask(taskId),
      });
    },
  });
}

export function useDeleteComment(taskId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId: number) => commentsApi.remove(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.comments.byTask(taskId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.activity.byTask(taskId),
      });
    },
  });
}
