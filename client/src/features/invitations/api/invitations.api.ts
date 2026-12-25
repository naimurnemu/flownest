import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { InvitationAction } from "@/types/common";
import type {
  InvitationRecord,
  InviteUserPayload,
} from "../types/invitations.types";

export const invitationsApi = {
  listByTeam(teamId: number): Promise<InvitationRecord[]> {
    return apiClient.get<InvitationRecord[]>(
      API_ENDPOINTS.invitations.byTeam(teamId),
    );
  },

  inviteToTeam(
    teamId: number,
    payload: InviteUserPayload,
  ): Promise<InvitationRecord> {
    return apiClient.post<InvitationRecord, InviteUserPayload>(
      API_ENDPOINTS.invitations.createForTeam(teamId),
      payload,
    );
  },

  revoke(
    teamId: number,
    invitationId: number,
  ): Promise<InvitationRecord> {
    return apiClient.patch<InvitationRecord>(
      API_ENDPOINTS.invitations.revoke(teamId, invitationId),
    );
  },

  getMine(): Promise<InvitationRecord[]> {
    return apiClient.get<InvitationRecord[]>(API_ENDPOINTS.invitations.mine);
  },

  respond(
    invitationId: number,
    action: InvitationAction,
  ): Promise<{ message: string; status: string; teamId: number }> {
    return apiClient.post<
      { message: string; status: string; teamId: number },
      { action: InvitationAction }
    >(API_ENDPOINTS.invitations.respond(invitationId), { action });
  },
};
