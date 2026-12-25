import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  CreateTeamPayload,
  LookedUpUser,
  TeamDetail,
  TeamSummary,
  UpdateTeamPayload,
  UpdateTeamSectionsPayload,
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

  update(teamId: number, payload: UpdateTeamPayload): Promise<TeamSummary> {
    return apiClient.patch<TeamSummary, UpdateTeamPayload>(
      API_ENDPOINTS.teams.update(teamId),
      payload,
    );
  },

  remove(teamId: number): Promise<{ message: string }> {
    return apiClient.delete<{ message: string }>(
      API_ENDPOINTS.teams.remove(teamId),
    );
  },

  updateSections(
    teamId: number,
    payload: UpdateTeamSectionsPayload,
  ): Promise<TeamSummary> {
    return apiClient.patch<TeamSummary, UpdateTeamSectionsPayload>(
      API_ENDPOINTS.teams.updateSections(teamId),
      payload,
    );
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
