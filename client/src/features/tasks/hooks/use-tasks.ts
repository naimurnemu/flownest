"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants/query-keys";
import { tasksApi } from "../api/tasks.api";
import type {
  CreateTaskPayload,
  TaskRecord,
  UpdateTaskPayload,
} from "../types/tasks.types";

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
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.activity.all });
      if (variables.parentTaskId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.tasks.detail(variables.parentTaskId),
        });
      }
    },
  });
}

export interface QuickCreateTaskVariables {
  teamId: number;
  projectId: number;
  payload: CreateTaskPayload;
  optimisticCreator?: {
    id: number;
    fullName: string;
    email?: string;
  };
  optimisticAssignee?: {
    id: number;
    fullName: string;
    email?: string;
    avatarUrl?: string | null;
  } | null;
}

export function useQuickCreateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, projectId, payload }: QuickCreateTaskVariables) =>
      tasksApi.create(teamId, projectId, payload),
    onMutate: async ({
      teamId,
      projectId,
      payload,
      optimisticCreator,
      optimisticAssignee,
    }) => {
      const targetKey = QUERY_KEYS.tasks.byProject(teamId, projectId);
      await queryClient.cancelQueries({ queryKey: targetKey });

      const previousList = queryClient.getQueryData<TaskRecord[]>(targetKey);
      const maxNum = (previousList ?? []).reduce(
        (acc, item) => Math.max(acc, item.taskNumber ?? 0),
        0,
      );
      const nowIso = new Date().toISOString();
      const tempTask: TaskRecord = {
        id: -Math.floor(Date.now() % 1_000_000),
        taskNumber: maxNum + 1,
        title: payload.title,
        description: payload.description ?? null,
        feature: payload.feature ?? null,
        labels: payload.labels ?? [],
        status: payload.status ?? "To Do",
        priority: payload.priority ?? "MEDIUM",
        teamId,
        projectId,
        parentTaskId: payload.parentTaskId ?? null,
        assigneeId: payload.assigneeId ?? null,
        creatorId: optimisticCreator?.id ?? 0,
        lastEditedById: null,
        createdAt: nowIso,
        updatedAt: nowIso,
        assignee: optimisticAssignee ?? null,
        creator: optimisticCreator,
        subTasks: [],
      };

      queryClient.setQueryData<TaskRecord[]>(targetKey, (old) => [
        tempTask,
        ...(old ?? []),
      ]);

      return { targetKey, previousList };
    },
    onError: (_err, _vars, context) => {
      if (context) {
        queryClient.setQueryData(context.targetKey, context.previousList);
      }
    },
    onSettled: (_data, _err, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.tasks.byProject(
          variables.teamId,
          variables.projectId,
        ),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.activity.all });
    },
  });
}

export interface UpdateTaskVariables {
  taskId: number;
  payload: UpdateTaskPayload;
  optimisticAssignee?: {
    id: number;
    fullName: string;
    email?: string;
    avatarUrl?: string | null;
  } | null;
}

function applyOptimisticTaskPatch(
  task: TaskRecord,
  taskId: number,
  payload: UpdateTaskPayload,
  optimisticAssignee?: UpdateTaskVariables["optimisticAssignee"],
): TaskRecord {
  const nextSubTasks = task.subTasks?.map((sub) =>
    sub.id === taskId
      ? applyOptimisticTaskPatch(sub, taskId, payload, optimisticAssignee)
      : sub,
  );

  if (task.id !== taskId) {
    return nextSubTasks !== task.subTasks
      ? { ...task, subTasks: nextSubTasks }
      : task;
  }

  const nextAssignee =
    optimisticAssignee !== undefined
      ? optimisticAssignee
      : payload.assigneeId === null
        ? null
        : task.assignee;

  return {
    ...task,
    ...(payload.title !== undefined ? { title: payload.title } : {}),
    ...(payload.description !== undefined
      ? { description: payload.description ?? null }
      : {}),
    ...(payload.feature !== undefined
      ? { feature: payload.feature ?? null }
      : {}),
    ...(payload.labels !== undefined ? { labels: payload.labels } : {}),
    ...(payload.status !== undefined ? { status: payload.status } : {}),
    ...(payload.priority !== undefined ? { priority: payload.priority } : {}),
    ...(payload.assigneeId !== undefined
      ? { assigneeId: payload.assigneeId, assignee: nextAssignee }
      : {}),
    updatedAt: new Date().toISOString(),
    subTasks: nextSubTasks,
  };
}

export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, payload }: UpdateTaskVariables) =>
      tasksApi.update(taskId, payload),
    onMutate: async ({ taskId, payload, optimisticAssignee }) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.tasks.all });

      const previousLists = queryClient.getQueriesData<TaskRecord[]>({
        queryKey: ["tasks", "project"],
      });
      const detailKey = QUERY_KEYS.tasks.detail(taskId);
      const previousDetail = queryClient.getQueryData<TaskRecord>(detailKey);

      for (const [key, list] of previousLists) {
        if (!list) continue;
        queryClient.setQueryData<TaskRecord[]>(
          key,
          list.map((item) =>
            applyOptimisticTaskPatch(item, taskId, payload, optimisticAssignee),
          ),
        );
      }

      if (previousDetail) {
        queryClient.setQueryData<TaskRecord>(
          detailKey,
          applyOptimisticTaskPatch(
            previousDetail,
            taskId,
            payload,
            optimisticAssignee,
          ),
        );
      }

      return { previousLists, detailKey, previousDetail };
    },
    onError: (_err, _vars, context) => {
      if (!context) return;
      for (const [key, list] of context.previousLists) {
        queryClient.setQueryData(key, list);
      }
      if (context.previousDetail !== undefined) {
        queryClient.setQueryData(context.detailKey, context.previousDetail);
      }
    },
    onSettled: (_data, _err, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tasks.all });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.tasks.detail(variables.taskId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.activity.all });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (taskId: number) => tasksApi.remove(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tasks.all });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.activity.all });
    },
  });
}
