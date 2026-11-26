import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  CreateTeamPayload,
  LookedUpUser,
  TeamDetail,
  TeamSummary,
} from "../types/teams.types";

export const teamsApi = {
  create(payload: CreateTeamPayload): Promise<TeamSummary> {
    return apiClient.post<TeamSummary, CreateTeamPayload>(
      API_ENDPOINTS.teams.create,
      payload,
    );
  },

  getMine(): Promise<TeamSummary[]> {
    return apiClient.get<TeamSummary[]>(API_ENDPOINTS.teams.mine);
  },

  getById(teamId: number): Promise<TeamDetail> {
    return apiClient.get<TeamDetail>(API_ENDPOINTS.teams.detail(teamId));
  },

  lookupUser(email: string): Promise<LookedUpUser> {
    return apiClient.get<LookedUpUser>(API_ENDPOINTS.teams.lookupUser, {
      params: { email },
    });
  },

  removeMember(
    teamId: number,
    userId: number,
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.delete<{ success: boolean; message: string }>(
      API_ENDPOINTS.teams.removeMember(teamId, userId),
    );
  },
};
