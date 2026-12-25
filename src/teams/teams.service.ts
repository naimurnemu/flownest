import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTeamDto } from './dto/create-team.dto.js';
import { UpdateTeamDto } from './dto/update-team.dto.js';
import { UpdateTeamSectionsDto } from './dto/update-team-sections.dto.js';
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

  private getRoleName(user: AuthenticatedUser): string {
    return (
      (typeof user.role === 'string' ? user.role : user.role?.name) ?? ''
    ).toLowerCase();
  }

  private ensureManagerOrAdmin(user: AuthenticatedUser) {
    const roleName = this.getRoleName(user);

    if (roleName !== 'manager' && roleName !== 'admin') {
      throw new ForbiddenException(
        'Only managers or administrators can perform this action',
      );
    }
  }

  private async ensureTeamManagerOrAdmin(
    teamId: number,
    user: AuthenticatedUser,
  ) {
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

    if (this.getRoleName(user) !== 'admin' && team.managerId !== user.id) {
      throw new ForbiddenException(
        'Only this team manager or an administrator can perform this action',
      );
    }

    return team;
  }

  private normalizeBoardSections(rawSections: string[]): string[] {
    const seen = new Set<string>();
    const cleaned: string[] = [];

    for (const raw of rawSections) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      cleaned.push(trimmed);
    }

    if (cleaned.length === 0) {
      throw new BadRequestException(
        'Add at least one board section for this team',
      );
    }

    return cleaned;
  }

  // Create a team. The current manager or admin becomes its manager.
  async create(dto: CreateTeamDto, user: AuthenticatedUser) {
    this.ensureManagerOrAdmin(user);
    const boardSections = this.normalizeBoardSections(dto.boardSections);

    return this.prisma.team.create({
      data: {
        name: dto.name.trim(),
        description: dto.description?.trim() || undefined,
        boardSections,
        managerId: user.id,
      },
      select: {
        id: true,
        name: true,
        description: true,
        boardSections: true,
        managerId: true,
        createdAt: true,
      },
    });
  }

  async update(teamId: number, dto: UpdateTeamDto, user: AuthenticatedUser) {
    await this.ensureTeamManagerOrAdmin(teamId, user);

    return this.prisma.team.update({
      where: { id: teamId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description?.trim() || null }
          : {}),
      },
      select: {
        id: true,
        name: true,
        description: true,
        boardSections: true,
        managerId: true,
        createdAt: true,
      },
    });
  }

  async remove(teamId: number, user: AuthenticatedUser) {
    await this.ensureTeamManagerOrAdmin(teamId, user);

    await this.prisma.$transaction([
      this.prisma.task.deleteMany({ where: { teamId } }),
      this.prisma.project.deleteMany({ where: { teamId } }),
      this.prisma.teamInvitation.deleteMany({ where: { teamId } }),
      this.prisma.teamMember.deleteMany({ where: { teamId } }),
      this.prisma.team.delete({ where: { id: teamId } }),
    ]);

    return {
      message: 'Team deleted successfully',
    };
  }

  async updateBoardSections(
    teamId: number,
    dto: UpdateTeamSectionsDto,
    user: AuthenticatedUser,
  ) {
    await this.ensureTeamManagerOrAdmin(teamId, user);
    const boardSections = this.normalizeBoardSections(dto.boardSections);

    return this.prisma.team.update({
      where: { id: teamId },
      data: { boardSections },
      select: {
        id: true,
        name: true,
        description: true,
        boardSections: true,
        managerId: true,
        createdAt: true,
      },
    });
  }

  async findMine(user: AuthenticatedUser) {
    const isAdmin = this.getRoleName(user) === 'admin';

    return this.prisma.team.findMany({
      where: isAdmin
        ? undefined
        : {
            OR: [
              { managerId: user.id },
              {
                members: {
                  some: { userId: user.id },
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
            avatarUrl: true,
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

  async findOne(teamId: number, user: AuthenticatedUser) {
    const isAdmin = this.getRoleName(user) === 'admin';

    const team = await this.prisma.team.findFirst({
      where: isAdmin
        ? { id: teamId }
        : {
            id: teamId,
            OR: [
              { managerId: user.id },
              {
                members: {
                  some: { userId: user.id },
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
            avatarUrl: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                avatarUrl: true,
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
    this.ensureManagerOrAdmin(user);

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
    this.ensureManagerOrAdmin(user);

    await this.ensureTeamManagerOrAdmin(teamId, user);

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
