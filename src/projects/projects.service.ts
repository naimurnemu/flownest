import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { UpdateProjectDto } from './dto/update-project.dto.js';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  private async isAdminUser(userId: number): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: { select: { name: true } } },
    });
    return user?.role.name.toLowerCase() === 'admin';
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

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: {
          select: {
            name: true,
          },
        },
      },
    });

    const roleName = user?.role.name.toLowerCase();
    if (roleName === 'admin') {
      return true;
    }

    if (team.managerId !== userId) {
      throw new ForbiddenException(
        'Only this team manager can manage its projects',
      );
    }

    if (roleName !== 'manager') {
      throw new ForbiddenException('Manager role required');
    }

    return true;
  }

  private async ensureTeamAccess(teamId: number, userId: number) {
    if (await this.isAdminUser(userId)) {
      const team = await this.prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!team) {
        throw new NotFoundException('Project not found');
      }
      return team;
    }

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
      select: { id: true },
    });

    if (!team) {
      throw new NotFoundException('Project not found');
    }

    return team;
  }

  async create(teamId: number, userId: number, dto: CreateProjectDto) {
    await this.ensureTeamManager(teamId, userId);

    return this.prisma.project.create({
      data: {
        name: dto.name,
        status: dto.status ?? 'pending',
        teamId,
      },
    });
  }

  async findAll(userId: number) {
    const isAdmin = await this.isAdminUser(userId);

    return this.prisma.project.findMany({
      where: isAdmin
        ? undefined
        : {
            team: {
              OR: [
                { managerId: userId },
                { members: { some: { userId } } },
              ],
            },
          },
      include: {
        team: {
          select: {
            id: true,
            name: true,
            boardSections: true,
            manager: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findAllByTeam(teamId: number, userId: number) {
    await this.ensureTeamAccess(teamId, userId);

    return this.prisma.project.findMany({
      where: { teamId },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // Find one project, respecting team access.
  async findOne(projectId: number, userId: number) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    await this.ensureTeamAccess(project.teamId, userId);

    return project;
  }

  // Only the manager of the owning team can update.
  async update(projectId: number, dto: UpdateProjectDto, userId: number) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    await this.ensureTeamManager(project.teamId, userId);

    return this.prisma.project.update({
      where: { id: projectId },
      data: dto,
    });
  }

  // Only the manager of the owning team can delete.
  async remove(projectId: number, userId: number) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    await this.ensureTeamManager(project.teamId, userId);

    await this.prisma.$transaction([
      this.prisma.task.deleteMany({
        where: { projectId },
      }),
      this.prisma.project.delete({
        where: { id: projectId },
      }),
    ]);

    return {
      message: 'Project deleted successfully',
    };
  }
}
