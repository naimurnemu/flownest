"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants/query-keys";
import { tasksApi } from "../api/tasks.api";
import type { CreateTaskPayload, UpdateTaskPayload } from "../types/tasks.types";

export function useProjectTasks(teamId: number, projectId: number) {
  return useQuery({
    queryKey: QUERY_KEYS.tasks.byProject(teamId, projectId),
    queryFn: () => tasksApi.listByProject(teamId, projectId),
    enabled: teamId > 0 && projectId > 0,
  });
}

export function useTaskDetail(taskId: number) {
  return useQuery({
    queryKey: QUERY_KEYS.tasks.detail(taskId),
    queryFn: () => tasksApi.getById(taskId),
    enabled: Number.isFinite(taskId) && taskId > 0,
  });
}

export function useCreateTask(teamId: number, projectId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTaskPayload) =>
      tasksApi.create(teamId, projectId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.tasks.byProject(teamId, projectId),
      });
      if (variables.parentTaskId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.tasks.detail(variables.parentTaskId),
        });
      }
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      taskId,
      payload,
    }: {
      taskId: number;
      payload: UpdateTaskPayload;
    }) => tasksApi.update(taskId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tasks.all });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.tasks.detail(variables.taskId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.activity.byTask(variables.taskId),
      });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (taskId: number) => tasksApi.remove(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tasks.all });
    },
  });
}
