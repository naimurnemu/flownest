export const INVITATIONS_FEATURE_KEY = "invitations" as const;

export type InvitationStatusType =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "REVOKED"
  | "EXPIRED";

export type InvitationResponseAction = "ACCEPT" | "REJECT";

export interface TeamInvitationRecord {
  id: number;
  teamId: number;
  inviterId: number;
  inviteeId: number;
  status: InvitationStatusType;
  expiresAt: string;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
  team: {
    id: number;
    name: string;
    description?: string | null;
  };
  inviter: {
    id: number;
    fullName: string;
    email: string;
  };
}
