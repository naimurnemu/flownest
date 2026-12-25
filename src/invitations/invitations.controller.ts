import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { InvitationsService } from './invitations.service.js';
import { RequirePermissions } from '../authorization/decorators/permissions.decorator.js';
import { InviteUserDto } from './dto/invite-user.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { RespondInvitationDto } from './dto/respond-invitation.dto.js';

interface AuthenticatedUser {
  id: number;
}

@Controller()
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  // Team manager or admin views invitations sent for a team.
  @Get('teams/:teamId/invitations')
  @RequirePermissions('teams:read')
  findByTeam(
    @Param('teamId', ParseIntPipe) teamId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.invitationsService.findByTeam(teamId, user.id);
  }

  // Team manager or admin sends an invitation to a team.
  @Post('teams/:teamId/invitations')
  @RequirePermissions('teams:manage')
  create(
    @Param('teamId', ParseIntPipe) teamId: number,
    @Body() dto: InviteUserDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.invitationsService.create(teamId, dto, user);
  }

  // Team manager or admin revokes a pending team invitation.
  @Patch('teams/:teamId/invitations/:id/revoke')
  @RequirePermissions('teams:manage')
  revoke(
    @Param('teamId', ParseIntPipe) teamId: number,
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.invitationsService.revoke(teamId, id, user.id);
  }

  // Recipient views their own invitations.
  @Get('invitations/mine')
  @RequirePermissions('teams:read')
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.invitationsService.findMine(user.id);
  }

  // Recipient accepts or rejects an invitation.
  @Post(['invitations/:id/respond', 'invitations/:id/reject'])
  @RequirePermissions('teams:read')
  respond(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RespondInvitationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.invitationsService.respond(id, user.id, dto.action);
  }
}
