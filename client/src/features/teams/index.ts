export const TEAMS_FEATURE_KEY = "teams" as const;

export interface TeamManagerRef {
  id: number;
  fullName: string;
  email: string;
}

export interface TeamMemberItem {
  id: number;
  teamId: number;
  userId: number;
  joinedAt: string;
  user: {
    id: number;
    fullName: string;
    email: string;
  };
}

export interface TeamRecord {
  id: number;
  name: string;
  description: string | null;
  managerId: number;
  createdAt: string;
  updatedAt?: string;
  manager: TeamManagerRef;
  members?: TeamMemberItem[];
  _count: {
    members?: number;
    projects: number;
  };
}

export interface CreateTeamInput {
  name: string;
  description?: string;
}
