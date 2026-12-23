"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants/query-keys";
import { teamsApi } from "../api/teams.api";
import type {
  CreateTeamPayload,
  UpdateTeamSectionsPayload,
} from "../types/teams.types";

export function useMyTeams(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.teams.mine(),
    queryFn: () => teamsApi.getMine(),
    enabled,
  });
}

export function useTeamDetail(teamId: number) {
  return useQuery({
    queryKey: QUERY_KEYS.teams.detail(teamId),
    queryFn: () => teamsApi.getById(teamId),
    enabled: Number.isFinite(teamId) && teamId > 0,
  });
}

export function useLookupUser(email: string, enabled: boolean) {
  return useQuery({
    queryKey: QUERY_KEYS.teams.lookupUser(email),
    queryFn: () => teamsApi.lookupUser(email),
    enabled: enabled && email.trim().length > 3,
    retry: false,
  });
}

export function useCreateTeam() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTeamPayload) => teamsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.teams.all });
    },
  });
}

export function useUpdateTeamSections() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      teamId,
      payload,
    }: {
      teamId: number;
      payload: UpdateTeamSectionsPayload;
    }) => teamsApi.updateSections(teamId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.teams.detail(variables.teamId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.teams.mine() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.projects.all });
    },
  });
}

export function useRemoveTeamMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, userId }: { teamId: number; userId: number }) =>
      teamsApi.removeMember(teamId, userId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.teams.detail(variables.teamId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.teams.mine() });
    },
  });
}
