import { IsEnum } from 'class-validator';

export enum InvitationAction {
  ACCEPT = 'ACCEPT',
  REJECT = 'REJECT',
}

export class RespondInvitationDto {
  @IsEnum(InvitationAction)
  action!: InvitationAction;
}