"use client";

import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants/query-keys";
import { activityApi } from "../api/activity.api";
import type { ActivityScope } from "../types/activity.types";

export function useGlobalActivity(enabled = true, scope: ActivityScope = "all") {
  return useQuery({
    queryKey: QUERY_KEYS.activity.global(scope),
    queryFn: () => activityApi.listGlobal({ scope }),
    enabled,
  });
}

export function useTeamActivity(
  teamId: number,
  enabled = true,
  scope: ActivityScope = "all",
) {
  return useQuery({
    queryKey: QUERY_KEYS.activity.byTeam(teamId, scope),
    queryFn: () => activityApi.listByTeam(teamId, scope),
    enabled: enabled && Number.isFinite(teamId) && teamId > 0,
  });
}

export function useTaskActivity(taskId: number) {
  return useQuery({
    queryKey: QUERY_KEYS.activity.byTask(taskId),
    queryFn: () => activityApi.listByTask(taskId),
    enabled: Number.isFinite(taskId) && taskId > 0,
  });
}
