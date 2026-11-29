"use client";

import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants/query-keys";
import { activityApi } from "../api/activity.api";

export function useGlobalActivity(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.activity.global(),
    queryFn: () => activityApi.listGlobal(),
    enabled,
  });
}

export function useTaskActivity(taskId: number) {
  return useQuery({
    queryKey: QUERY_KEYS.activity.byTask(taskId),
    queryFn: () => activityApi.listByTask(taskId),
    enabled: Number.isFinite(taskId) && taskId > 0,
  });
}
