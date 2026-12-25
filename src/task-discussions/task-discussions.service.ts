import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActivityQueryDto } from './dto/activity-query.dto.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { UpdateCommentDto } from './dto/update-comment.dto.js';

@Injectable()
export class TaskDiscussionsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getUserRoleName(userId: number): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: { select: { name: true } } },
    });
    return user?.role.name.toLowerCase() ?? 'member';
  }

  private async isAdminUser(userId: number): Promise<boolean> {
    return (await this.getUserRoleName(userId)) === 'admin';
  }

  private async ensureTeamMembershipOrOwnership(
    teamId: number,
    userId: number,
  ) {
    const team = await this.prisma.team.findFirst({
      where: {
        id: teamId,
        OR: [{ managerId: userId }, { members: { some: { userId } } }],
      },
      select: { id: true },
    });

    if (!team) {
      throw new ForbiddenException(
        'You do not have access to activity for this team',
      );
    }
  }

  private async getAccessibleTask(taskId: number, userId: number) {
    const isAdmin = await this.isAdminUser(userId);

    const task = await this.prisma.task.findFirst({
      where: isAdmin
        ? { id: taskId }
        : {
            id: taskId,
            OR: [
              { team: { managerId: userId } },
              { team: { members: { some: { userId } } } },
            ],
          },
      select: {
        id: true,
        taskNumber: true,
        teamId: true,
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  private async isTeamManager(teamId: number, userId: number) {
    if (await this.isAdminUser(userId)) {
      return true;
    }

    const team = await this.prisma.team.findFirst({
      where: {
        id: teamId,
        managerId: userId,
      },
      select: { id: true },
    });

    return Boolean(team);
  }

  async createComment(taskId: number, userId: number, dto: CreateCommentDto) {
    const task = await this.getAccessibleTask(taskId, userId);

    return this.prisma.$transaction(async (tx) => {
      const comment = await tx.taskComment.create({
        data: {
          taskId,
          authorId: userId,
          content: dto.content,
        },
        include: {
          author: {
            select: {
              id: true,
              fullName: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      });

      await tx.taskActivity.create({
        data: {
          taskId,
          actorId: userId,
          type: 'COMMENT_ADDED',
          details: {
            commentId: comment.id,
            taskNumber: task.taskNumber,
          },
        },
      });

      return comment;
    });
  }

  async findComments(taskId: number, userId: number) {
    await this.getAccessibleTask(taskId, userId);

    return this.prisma.taskComment.findMany({
      where: { taskId },
      include: {
        author: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async updateComment(
    commentId: number,
    userId: number,
    dto: UpdateCommentDto,
  ) {
    const isAdmin = await this.isAdminUser(userId);

    const comment = await this.prisma.taskComment.findFirst({
      where: isAdmin
        ? { id: commentId }
        : {
            id: commentId,
            task: {
              OR: [
                { team: { managerId: userId } },
                { team: { members: { some: { userId } } } },
              ],
            },
          },
      include: {
        task: {
          select: { teamId: true, taskNumber: true },
        },
      },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    const isManager = await this.isTeamManager(comment.task.teamId, userId);

    if (comment.authorId !== userId && !isManager) {
      throw new ForbiddenException('You can only edit your own comments');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.taskComment.update({
        where: { id: commentId },
        data: { content: dto.content },
        include: {
          author: {
            select: {
              id: true,
              fullName: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      });

      await tx.taskActivity.create({
        data: {
          taskId: comment.taskId,
          actorId: userId,
          type: 'COMMENT_UPDATED',
          details: {
            commentId,
            taskNumber: comment.task.taskNumber,
          },
        },
      });

      return updated;
    });
  }

  async removeComment(commentId: number, userId: number) {
    const isAdmin = await this.isAdminUser(userId);

    const comment = await this.prisma.taskComment.findFirst({
      where: isAdmin
        ? { id: commentId }
        : {
            id: commentId,
            task: {
              OR: [
                { team: { managerId: userId } },
                { team: { members: { some: { userId } } } },
              ],
            },
          },
      include: {
        task: {
          select: { teamId: true, taskNumber: true },
        },
      },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    const isManager = await this.isTeamManager(comment.task.teamId, userId);

    if (comment.authorId !== userId && !isManager) {
      throw new ForbiddenException('You can only delete your own comments');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.taskComment.delete({
        where: { id: commentId },
      });

      await tx.taskActivity.create({
        data: {
          taskId: comment.taskId,
          actorId: userId,
          type: 'COMMENT_DELETED',
          details: {
            commentId,
            taskNumber: comment.task.taskNumber,
          },
        },
      });
    });

    return { message: 'Comment deleted successfully' };
  }

  /**
   * Role-enforced workspace activity feed:
   * - `admin`: sees entire workspace activity (optional `scope=mine`, `teamId`, `type`)
   * - `manager`: sees all activity across their teams + their own activity (optional `scope=mine`, `teamId`, `type`)
   * - `user` (any non-admin, non-manager role): strictly sees ONLY their own activity (`actorId = userId`)
   */
  async findWorkspaceActivity(userId: number, query: ActivityQueryDto = {}) {
    const roleName = await this.getUserRoleName(userId);
    const { scope, teamId, type, limit = 200 } = query;

    if (teamId && roleName !== 'admin') {
      await this.ensureTeamMembershipOrOwnership(teamId, userId);
    }

    let where: Prisma.TaskActivityWhereInput;

    if (roleName === 'admin') {
      where = {
        ...(scope === 'mine' ? { actorId: userId } : {}),
        ...(teamId ? { task: { teamId } } : {}),
        ...(type ? { type } : {}),
      };
    } else if (roleName === 'manager') {
      if (scope === 'mine') {
        where = {
          actorId: userId,
          ...(teamId ? { task: { teamId } } : {}),
          ...(type ? { type } : {}),
        };
      } else if (teamId) {
        where = {
          task: { teamId },
          ...(type ? { type } : {}),
        };
      } else {
        where = {
          ...(type ? { type } : {}),
          OR: [
            { actorId: userId },
            {
              task: {
                team: {
                  OR: [
                    { managerId: userId },
                    { members: { some: { userId } } },
                  ],
                },
              },
            },
          ],
        };
      }
    } else {
      // Regular user: strictly sees ONLY their own activity
      where = {
        actorId: userId,
        ...(teamId
          ? { task: { teamId } }
          : {
              task: {
                OR: [
                  { team: { managerId: userId } },
                  { team: { members: { some: { userId } } } },
                ],
              },
            }),
        ...(type ? { type } : {}),
      };
    }

    return this.prisma.taskActivity.findMany({
      where,
      include: {
        actor: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
        task: {
          select: {
            id: true,
            taskNumber: true,
            title: true,
            status: true,
            priority: true,
            project: {
              select: {
                id: true,
                name: true,
              },
            },
            team: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async findActivity(taskId: number, userId: number) {
    await this.getAccessibleTask(taskId, userId);
    const roleName = await this.getUserRoleName(userId);
    const isRegularUser = roleName !== 'admin' && roleName !== 'manager';

    return this.prisma.taskActivity.findMany({
      where: {
        taskId,
        ...(isRegularUser ? { actorId: userId } : {}),
      },
      include: {
        actor: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
