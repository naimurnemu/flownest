import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTeamDto } from './dto/create-team.dto.js';
import { NotificationsGateway } from '../notifications/notifications.gateway.js';

interface AuthenticatedUser {
  id: number;
  email: string;
  fullName: string;
  role: string | { name: string };
}

@Injectable()
export class TeamsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsGateway: NotificationsGateway,
  ) {}

  private ensureManager(user: AuthenticatedUser) {
    const roleName =
      typeof user.role === 'string' ? user.role : user.role?.name;

    if (roleName !== 'manager') {
      throw new ForbiddenException('Only managers can perform this action');
    }
  }

  private async ensureTeamManager(teamId: number, userId: number) {
    const team = await this.prisma.team.findUnique({
      where: { id: teamId },
      select: {
        id: true,
        managerId: true,
      },
    });

    if (!team) {
      throw new NotFoundException('Team not found');
    }

    if (team.managerId !== userId) {
      throw new ForbiddenException(
        'Only this team manager can perform this action',
      );
    }

    return team;
  }

  // Create a team. The current manager becomes its manager.
  async create(dto: CreateTeamDto, user: AuthenticatedUser) {
    this.ensureManager(user);

    return this.prisma.team.create({
      data: {
        name: dto.name,
        description: dto.description,
        managerId: user.id,
      },
      select: {
        id: true,
        name: true,
        description: true,
        managerId: true,
        createdAt: true,
      },
    });
  }

  async findMine(userId: number) {
    return this.prisma.team.findMany({
      where: {
        OR: [
          { managerId: userId },
          {
            members: {
              some: { userId },
            },
          },
        ],
      },
      include: {
        manager: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
        _count: {
          select: {
            members: true,
            projects: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(teamId: number, userId: number) {
    const team = await this.prisma.team.findFirst({
      where: {
        id: teamId,
        OR: [
          { managerId: userId },
          {
            members: {
              some: { userId },
            },
          },
        ],
      },
      include: {
        manager: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            projects: true,
          },
        },
      },
    });

    if (!team) {
      throw new NotFoundException('Team not found');
    }

    return team;
  }

  async lookupUser(email: string, user: AuthenticatedUser) {
    this.ensureManager(user);

    const foundUser = await this.prisma.user.findUnique({
      where: {
        email: email,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
      },
    });

    if (!foundUser || !foundUser.isActive) {
      throw new NotFoundException(
        'No active registered user found with this email',
      );
    }

    return foundUser;
  }

  async removeMember(
    teamId: number,
    targetUserId: number,
    user: AuthenticatedUser,
  ) {
    this.ensureManager(user);

    await this.ensureTeamManager(teamId, user.id);

    if (targetUserId === user.id) {
      throw new ForbiddenException('A team manager cannot remove themselves');
    }

    return this.prisma.$transaction(async (tx) => {
      const membership = await tx.teamMember.findUnique({
        where: {
          teamId_userId: {
            teamId,
            userId: targetUserId,
          },
        },
        select: {
          id: true,
          user: {
            select: {
              fullName: true,
            },
          },
        },
      });

      if (!membership) {
        throw new NotFoundException('Team member not found');
      }

      await tx.teamMember.delete({
        where: {
          teamId_userId: {
            teamId,
            userId: targetUserId,
          },
        },
      });

      const notification = await tx.notification.create({
        data: {
          userId: targetUserId,
          type: 'TEAM_MEMBER_REMOVED',
          title: 'Removed from team',
          message: 'You have been removed from a team',
          data: {
            teamId,
          },
        },
      });

      return notification;
    }).then((notification) => {
      this.notificationsGateway.emitNotification(targetUserId, notification);
      return {
        success: true,
        message: 'Team member romoved successfully',
      };
    });
  }
}
