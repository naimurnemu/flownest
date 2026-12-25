import type { TeamDto, TeamMemberDto } from "@/types/api";

export type TeamSummary = TeamDto;
export type TeamDetail = TeamDto & { members: TeamMemberDto[] };

export interface CreateTeamPayload {
  name: string;
  description?: string;
  boardSections: string[];
}

export interface UpdateTeamPayload {
  name?: string;
  description?: string | null;
}

export interface UpdateTeamSectionsPayload {
  boardSections: string[];
}

export interface LookedUpUser {
  id: number;
  email: string;
  fullName: string;
  isActive: boolean;
}
