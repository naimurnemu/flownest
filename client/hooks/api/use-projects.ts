"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import { queryKeys } from "./query-keys";
import type {
  CreateProjectPayload,
  ProjectItem,
  UpdateProjectPayload,
} from "@/types/api";

export function useTeamProjectsQuery(teamId: number) {
  return useQuery({
    queryKey: queryKeys.projects.byTeam(teamId),
    queryFn: () => apiRequest<ProjectItem[]>(`/projects/teams/${teamId}/projects`),
    enabled: Number.isFinite(teamId) && teamId > 0,
  });
}

export function useProjectQuery(projectId: number) {
  return useQuery({
    queryKey: queryKeys.projects.detail(projectId),
    queryFn: () => apiRequest<ProjectItem>(`/projects/projects/${projectId}`),
    enabled: Number.isFinite(projectId) && projectId > 0,
  });
}

export function useCreateProjectMutation(teamId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateProjectPayload) =>
      apiRequest<ProjectItem>(`/projects/teams/${teamId}/projects`, {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.byTeam(teamId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.teams.detail(teamId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.teams.mine });
    },
  });
}

export function useUpdateProjectMutation(teamId?: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ projectId, payload }: { projectId: number; payload: UpdateProjectPayload }) =>
      apiRequest<ProjectItem>(`/projects/projects/${projectId}`, {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.detail(variables.projectId) });
      if (teamId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.byTeam(teamId) });
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
      }
    },
  });
}

export function useDeleteProjectMutation(teamId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (projectId: number) =>
      apiRequest<{ message: string }>(`/projects/projects/${projectId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.byTeam(teamId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.teams.detail(teamId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.teams.mine });
    },
  });
}
