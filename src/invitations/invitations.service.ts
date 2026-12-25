import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { InviteUserDto } from './dto/invite-user.dto.js';
import { InvitationAction } from './dto/respond-invitation.dto.js';
import { NotificationsGateway } from '../notifications/notifications.gateway.js';

interface AuthenticatedUser {
  id: number;
}

@Injectable()
export class InvitationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsGateway: NotificationsGateway,
  ) {}

  private async ensureTeamManager(teamId: number, userId: number) {
    const team = await this.prisma.team.findUnique({
      where: { id: teamId },
      select: {
        id: true,
        name: true,
        managerId: true,
      },
    });

    if (!team) {
      throw new NotFoundException('Team not found');
    }

    const actor = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: {
          select: { name: true },
        },
      },
    });

    const roleName = actor?.role.name.toLowerCase();
    if (roleName === 'admin') {
      return team;
    }

    if (team.managerId !== userId) {
      throw new ForbiddenException('Only this team manager can invite members');
    }

    if (roleName !== 'manager') {
      throw new ForbiddenException(
        'Your manager role is required for this action',
      );
    }

    return team;
  }

  // Return invitations sent for a specific team (manager or admin).
  async findByTeam(teamId: number, userId: number) {
    await this.ensureTeamManager(teamId, userId);

    await this.prisma.teamInvitation.updateMany({
      where: {
        teamId,
        status: 'PENDING',
        expiresAt: { lte: new Date() },
      },
      data: { status: 'EXPIRED' },
    });

    return this.prisma.teamInvitation.findMany({
      where: { teamId },
      include: {
        team: {
          select: {
            id: true,
            name: true,
          },
        },
        inviter: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
        invitee: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Revoke a pending team invitation (manager or admin).
  async revoke(teamId: number, invitationId: number, userId: number) {
    await this.ensureTeamManager(teamId, userId);

    const invitation = await this.prisma.teamInvitation.findFirst({
      where: {
        id: invitationId,
        teamId,
      },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    if (invitation.status !== 'PENDING') {
      throw new BadRequestException(
        'Only pending invitations can be revoked',
      );
    }

    return this.prisma.teamInvitation.update({
      where: { id: invitationId },
      data: {
        status: 'REVOKED',
        respondedAt: new Date(),
      },
    });
  }

  // Manager sends an invitation using the recipient's exact email.
  async create(teamId: number, dto: InviteUserDto, user: AuthenticatedUser) {
    const team = await this.ensureTeamManager(teamId, user.id);

    const email = dto.email.trim().toLowerCase();

    const invitee = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
      },
    });

    if (!invitee || !invitee.isActive) {
      throw new NotFoundException(
        'No active registered user found with this email',
      );
    }

    if (invitee.id === user.id) {
      throw new BadRequestException('You cannot invite yourself');
    }

    const membership = await this.prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId,
          userId: invitee.id,
        },
      },
    });

    if (membership) {
      throw new BadRequestException('This user is already a team member');
    }

    const existingInvitation = await this.prisma.teamInvitation.findFirst({
      where: {
        teamId,
        inviteeId: invitee.id,
        status: 'PENDING',
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (existingInvitation) {
      throw new BadRequestException(
        'A pending invitation already exists for this user',
      );
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const { invitation, notification } = await this.prisma.$transaction(
      async (tx) => {
        const createdInvitation = await tx.teamInvitation.create({
          data: {
            teamId,
            inviterId: user.id,
            inviteeId: invitee.id,
            expiresAt,
          },
          select: {
            id: true,
            status: true,
            expiresAt: true,
            createdAt: true,
            team: {
              select: {
                id: true,
                name: true,
              },
            },
            invitee: {
              select: {
                id: true,
                email: true,
                fullName: true,
              },
            },
          },
        });

        const createdNotification = await tx.notification.create({
          data: {
            userId: invitee.id,
            type: 'TEAM_INVITATION',
            title: 'Team invitation',
            message: `You have been invited to join ${team.name}.`,
            data: {
              invitationId: createdInvitation.id,
              teamId,
            },
          },
        });

        return {
          invitation: createdInvitation,
          notification: createdNotification,
        };
      },
    );

    this.notificationsGateway.emitNotification(invitee.id, notification);

    return invitation;
  }

  // Return invitations addressed to the current user.
  async findMine(userId: number) {
    const now = new Date();

    // Mark expired pending invitations before returning the list.
    await this.prisma.teamInvitation.updateMany({
      where: {
        inviteeId: userId,
        status: 'PENDING',
        expiresAt: {
          lte: now,
        },
      },
      data: {
        status: 'EXPIRED',
      },
    });

    return this.prisma.teamInvitation.findMany({
      where: {
        inviteeId: userId,
      },
      include: {
        team: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
        inviter: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // Respond to an invitation. Only its recipient can do it.
  async respond(
    invitationId: number,
    userId: number,
    action: InvitationAction,
  ) {
    const expired = await this.prisma.teamInvitation.updateMany({
      where: {
        id: invitationId,
        inviteeId: userId,
        status: 'PENDING',
        expiresAt: { lte: new Date() },
      },
      data: { status: 'EXPIRED' },
    });

    if (expired.count > 0) {
      throw new BadRequestException('This invitation has expired');
    }

    return this.prisma.$transaction(async (tx) => {
      const invitation = await tx.teamInvitation.findFirst({
        where: {
          id: invitationId,
          inviteeId: userId,
        },
        include: {
          team: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!invitation) {
        throw new NotFoundException('Invitation not found');
      }

      if (invitation.status !== 'PENDING') {
        throw new BadRequestException('This invitation is no longer pending');
      }

      if (invitation.expiresAt <= new Date()) {
        throw new BadRequestException('This invitation has expired');
      }

      const accepted = action === InvitationAction.ACCEPT;

      const updated = await tx.teamInvitation.updateMany({
        where: {
          id: invitationId,
          inviteeId: userId,
          status: 'PENDING',
          expiresAt: { gt: new Date() },
        },
        data: {
          status: accepted ? 'ACCEPTED' : 'REJECTED',
          respondedAt: new Date(),
        },
      });

      if (updated.count !== 1) {
        throw new BadRequestException(
          'This invitation has already been processed',
        );
      }

      if (accepted) {
        await tx.teamMember.create({
          data: {
            teamId: invitation.teamId,
            userId,
          },
        });
      }

      const notification = await tx.notification.create({
        data: {
          userId: invitation.inviterId,
          type: accepted
            ? 'TEAM_INVITATION_ACCEPTED'
            : 'TEAM_INVITATION_REJECTED',
          title: accepted ? 'Invitation accepted' : 'Invitation rejected',
          message: accepted
            ? `A user accepted your invitation to ${invitation.team.name}.`
            : `A user rejected your invitation to ${invitation.team.name}.`,
          data: {
            invitationId,
            teamId: invitation.teamId,
            userId,
          },
        },
      });

      return {
        inviterId: invitation.inviterId,
        notification,
        response: {
          message: accepted
            ? 'Invitation accepted successfully'
            : 'Invitation rejected successfully',
          status: accepted ? 'ACCEPTED' : 'REJECTED',
          teamId: invitation.teamId,
        },
      };
    }).then(({ inviterId, notification, response }) => {
      this.notificationsGateway.emitNotification(inviterId, notification);
      return response;
    });
  }
}
