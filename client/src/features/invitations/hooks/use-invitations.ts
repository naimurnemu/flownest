"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants/query-keys";
import type { InvitationAction } from "@/types/common";
import { invitationsApi } from "../api/invitations.api";
import type { InviteUserPayload } from "../types/invitations.types";

export function useMyInvitations(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.invitations.mine(),
    queryFn: () => invitationsApi.getMine(),
    enabled,
  });
}

export function useTeamInvitations(teamId: number, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.invitations.byTeam(teamId),
    queryFn: () => invitationsApi.listByTeam(teamId),
    enabled: enabled && Number.isFinite(teamId) && teamId > 0,
  });
}

export function useInviteTeamMember(teamId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: InviteUserPayload) =>
      invitationsApi.inviteToTeam(teamId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.teams.detail(teamId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.invitations.byTeam(teamId),
      });
    },
  });
}

export function useRevokeInvitation(teamId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: number) =>
      invitationsApi.revoke(teamId, invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.invitations.byTeam(teamId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.invitations.all });
    },
  });
}

export function useRespondInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      invitationId,
      action,
    }: {
      invitationId: number;
      action: InvitationAction;
    }) => invitationsApi.respond(invitationId, action),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.invitations.all });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.teams.all });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notifications.all });
    },
  });
}
