import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { Prisma } from '../generated/prisma/client.js';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  private async isAdminUser(userId: number): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: { select: { name: true } } },
    });
    return user?.role.name.toLowerCase() === 'admin';
  }

  // Verify the user belongs to the team, manages it, or is an admin.
  private async ensureTeamAccess(teamId: number, userId: number) {
    if (await this.isAdminUser(userId)) {
      const team = await this.prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true, boardSections: true },
      });
      if (!team) {
        throw new NotFoundException('Project or task not found');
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
      select: {
        id: true,
        boardSections: true,
      },
    });

    if (!team) {
      throw new NotFoundException('Project or task not found');
    }

    return team;
  }

  // Verify the user manages the team or is an admin.
  private async ensureTeamManager(teamId: number, userId: number) {
    const team = await this.prisma.team.findUnique({
      where: { id: teamId },
      select: {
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
          select: { name: true },
        },
      },
    });

    const roleName = user?.role.name.toLowerCase();
    if (roleName === 'admin') {
      return;
    }

    if (team.managerId !== userId) {
      throw new ForbiddenException(
        'Only the team manager can perform this action',
      );
    }

    if (roleName !== 'manager') {
      throw new ForbiddenException('Manager role required');
    }
  }

  // Verify project belongs to the specified team.
  private async ensureProject(teamId: number, projectId: number) {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        teamId,
      },
      select: {
        id: true,
        teamId: true,
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project;
  }

  // Assignees must be active members or the team manager.
  private async ensureAssignee(teamId: number, assigneeId: number) {
    const team = await this.prisma.team.findFirst({
      where: {
        id: teamId,
        OR: [
          { managerId: assigneeId },
          {
            members: {
              some: { userId: assigneeId },
            },
          },
        ],
      },
      select: {
        id: true,
      },
    });

    if (!team) {
      throw new BadRequestException('Assignee must belong to this team');
    }

    const assignee = await this.prisma.user.findUnique({
      where: { id: assigneeId },
      select: { isActive: true },
    });

    if (!assignee?.isActive) {
      throw new BadRequestException('Assignee account is inactive');
    }
  }

  // Create a task or subtask.
  async create(
    teamId: number,
    projectId: number,
    dto: CreateTaskDto,
    userId: number,
  ) {
    const team = await this.ensureTeamAccess(teamId, userId);
    await this.ensureProject(teamId, projectId);

    const sections = team.boardSections ?? [];
    const requestedStatus = dto.status?.trim();
    if (
      requestedStatus &&
      sections.length > 0 &&
      !sections.includes(requestedStatus)
    ) {
      throw new BadRequestException(
        `Status must match one of this team's board sections (${sections.join(', ')})`,
      );
    }
    const resolvedStatus = requestedStatus || sections[0] || 'To Do';

    // Check that an assignee belongs to the team.
    if (dto.assigneeId !== undefined) {
      await this.ensureAssignee(teamId, dto.assigneeId);
    }

    // Verify parent task belongs to the same project and team.
    if (dto.parentTaskId !== undefined) {
      const parent = await this.prisma.task.findFirst({
        where: {
          id: dto.parentTaskId,
          projectId,
          teamId,
        },
        select: { id: true },
      });

      if (!parent) {
        throw new BadRequestException(
          'Parent task must belong to the same project and team',
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedProject = await tx.project.update({
        where: { id: projectId },
        data: { nextTaskNumber: { increment: 1 } },
        select: { nextTaskNumber: true },
      });
      const taskNumber = updatedProject.nextTaskNumber - 1;

      const task = await tx.task.create({
        data: {
          taskNumber,
          title: dto.title,
          description: dto.description,
          feature: dto.feature,
          labels: dto.labels ?? [],
          status: resolvedStatus,
          priority: dto.priority,
          teamId,
          projectId,
          parentTaskId: dto.parentTaskId,
          assigneeId: dto.assigneeId,
          creatorId: userId,
        },
        include: {
          assignee: {
            select: {
              id: true,
              fullName: true,
              email: true,
              avatarUrl: true,
            },
          },
          creator: {
            select: {
              id: true,
              fullName: true,
            },
          },
          parentTask: {
            select: {
              id: true,
              taskNumber: true,
              title: true,
            },
          },
        },
      });

      await tx.taskActivity.create({
        data: {
          taskId: task.id,
          actorId: userId,
          type: 'TASK_CREATED',
          details: {
            title: task.title,
            taskNumber: task.taskNumber,
            projectId: task.projectId,
            status: task.status,
          },
        },
      });

      return task;
    });
  }

  // List top-level tasks and their subtasks.
  async findAll(teamId: number, projectId: number, userId: number) {
    await this.ensureTeamAccess(teamId, userId);
    await this.ensureProject(teamId, projectId);

    return this.prisma.task.findMany({
      where: {
        teamId,
        projectId,
        parentTaskId: null,
      },
      include: {
        assignee: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
          },
        },
        creator: {
          select: {
            id: true,
            fullName: true,
          },
        },
        lastEditedBy: {
          select: {
            id: true,
            fullName: true,
          },
        },
        subTasks: {
          include: {
            assignee: {
              select: {
                id: true,
                fullName: true,
              },
            },
            creator: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // Find one task with its edit history and subtasks.
  async findOne(taskId: number, userId: number) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: {
        team: {
          select: { id: true },
        },
        assignee: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
          },
        },
        creator: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
        lastEditedBy: {
          select: {
            id: true,
            fullName: true,
          },
        },
        parentTask: {
          select: {
            id: true,
            taskNumber: true,
            title: true,
          },
        },
        subTasks: true,
        edits: {
          include: {
            editor: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    await this.ensureTeamAccess(task.teamId, userId);

    return task;
  }

  // Update a task and record the changes.
  async update(taskId: number, dto: UpdateTaskDto, userId: number) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const team = await this.ensureTeamAccess(task.teamId, userId);

    if (dto.status !== undefined) {
      const nextStatus = dto.status.trim();
      const sections = team.boardSections ?? [];
      if (sections.length > 0 && !sections.includes(nextStatus)) {
        throw new BadRequestException(
          `Status must match one of this team's board sections (${sections.join(', ')})`,
        );
      }
      dto.status = nextStatus;
    }

    if (dto.assigneeId !== undefined && dto.assigneeId !== null) {
      await this.ensureAssignee(task.teamId, dto.assigneeId);
    }

    const changes: Record<string, { old: unknown; new: unknown }> = {};

    for (const [key, newValue] of Object.entries(dto)) {
      const oldValue = task[key as keyof typeof task];

      if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
        changes[key] = {
          old: oldValue,
          new: newValue,
        };
      }
    }

    if (Object.keys(changes).length === 0) {
      return task;
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedTask = await tx.task.update({
        where: { id: taskId },
        data: {
          ...dto,
          lastEditedById: userId,
        },
      });

      await tx.taskEdit.create({
        data: {
          taskId,
          editorId: userId,
          changes: changes as Prisma.InputJsonValue,
        },
      });

      await tx.taskActivity.create({
        data: {
          taskId,
          actorId: userId,
          type: 'TASK_UPDATED',
          details: {
            taskNumber: updatedTask.taskNumber,
            changedFields: Object.keys(changes),
            ...(changes.status
              ? {
                  fromStatus: changes.status.old,
                  toStatus: changes.status.new,
                }
              : {}),
            ...(changes.priority
              ? {
                  fromPriority: changes.priority.old,
                  toPriority: changes.priority.new,
                }
              : {}),
          } as Prisma.InputJsonValue,
        },
      });

      return updatedTask;
    });
  }

  // Delete a task and its subtasks.
  async remove(taskId: number, userId: number) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    await this.ensureTeamManager(task.teamId, userId);

    await this.prisma.task.delete({
      where: { id: taskId },
    });

    return {
      message: 'Task deleted successfully',
    };
  }
}
