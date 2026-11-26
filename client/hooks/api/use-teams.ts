"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import { queryKeys } from "./query-keys";
import type {
  CreateTeamPayload,
  LookedUpUser,
  TeamDetail,
  TeamSummary,
} from "@/types/api";

export function useMyTeamsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.teams.mine,
    queryFn: () => apiRequest<TeamSummary[]>("/teams/mine"),
    enabled,
  });
}

export function useTeamQuery(teamId: number) {
  return useQuery({
    queryKey: queryKeys.teams.detail(teamId),
    queryFn: () => apiRequest<TeamDetail>(`/teams/${teamId}`),
    enabled: Number.isFinite(teamId) && teamId > 0,
  });
}

export function useLookupUserQuery(email: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.teams.lookup(email),
    queryFn: () =>
      apiRequest<LookedUpUser>("/teams/users/lookup", {
        query: { email },
      }),
    enabled: enabled && email.trim().length > 3,
    retry: false,
  });
}

export function useCreateTeamMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTeamPayload) =>
      apiRequest<TeamSummary>("/teams", {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.teams.all });
    },
  });
}

export function useRemoveTeamMemberMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, userId }: { teamId: number; userId: number }) =>
      apiRequest<{ success: boolean; message: string }>(
        `/teams/${teamId}/members/${userId}`,
        { method: "DELETE" },
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.teams.detail(variables.teamId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.teams.mine });
    },
  });
}
