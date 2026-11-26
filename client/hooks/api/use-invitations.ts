"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import { queryKeys } from "./query-keys";
import type {
  InvitationAction,
  InvitationItem,
  InviteUserPayload,
} from "@/types/api";

export function useMyInvitationsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.invitations.mine,
    queryFn: () => apiRequest<InvitationItem[]>("/invitations/mine"),
    enabled,
  });
}

export function useInviteUserMutation(teamId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: InviteUserPayload) =>
      apiRequest<InvitationItem>(`/teams/${teamId}/invitations`, {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.teams.detail(teamId) });
    },
  });
}

export function useRespondInvitationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, action }: { id: number; action: InvitationAction }) =>
      apiRequest<{ message: string; status: string; teamId: number }>(
        `/invitations/${id}/reject`,
        {
          method: "POST",
          body: { action },
        },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.invitations.mine });
      queryClient.invalidateQueries({ queryKey: queryKeys.teams.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}
