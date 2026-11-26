import type { InvitationDto } from "@/types/api";
import type { InvitationAction } from "@/types/common";

export type InvitationRecord = InvitationDto;

export interface InviteUserPayload {
  email: string;
}

export interface RespondInvitationPayload {
  action: InvitationAction;
}
