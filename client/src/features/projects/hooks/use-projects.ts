"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants/query-keys";
import { projectsApi } from "../api/projects.api";
import type {
  CreateProjectPayload,
  UpdateProjectPayload,
} from "../types/projects.types";

export function useAllProjects(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.projects.list(),
    queryFn: () => projectsApi.listAll(),
    enabled,
  });
}

export function useTeamProjects(teamId: number) {
  return useQuery({
    queryKey: QUERY_KEYS.projects.byTeam(teamId),
    queryFn: () => projectsApi.listByTeam(teamId),
    enabled: Number.isFinite(teamId) && teamId > 0,
  });
}

export function useProjectDetail(projectId: number) {
  return useQuery({
    queryKey: QUERY_KEYS.projects.detail(projectId),
    queryFn: () => projectsApi.getById(projectId),
    enabled: Number.isFinite(projectId) && projectId > 0,
  });
}

export function useCreateProject(teamId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateProjectPayload) =>
      projectsApi.create(teamId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.projects.byTeam(teamId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.teams.detail(teamId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.teams.mine() });
    },
  });
}

export function useUpdateProject(teamId?: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      projectId,
      payload,
    }: {
      projectId: number;
      payload: UpdateProjectPayload;
    }) => projectsApi.update(projectId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.projects.detail(variables.projectId),
      });
      if (teamId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.projects.byTeam(teamId),
        });
      } else {
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.projects.all });
      }
    },
  });
}

export function useDeleteProject(teamId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (projectId: number) => projectsApi.remove(projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.projects.byTeam(teamId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.teams.detail(teamId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.teams.mine() });
    },
  });
}
