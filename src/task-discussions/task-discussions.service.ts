import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { UpdateCommentDto } from './dto/update-comment.dto.js';

@Injectable()
export class TaskDiscussionsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getAccessibleTask(taskId: number, userId: number) {
    const task = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        OR: [
          { team: { managerId: userId } },
          { team: { members: { some: { userId } } } },
        ],
      },
      select: {
        id: true,
        teamId: true,
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  private async isTeamManager(teamId: number, userId: number) {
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
    const comment = await this.prisma.taskComment.findFirst({
      where: {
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
          select: { teamId: true },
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
            },
          },
        },
      });

      await tx.taskActivity.create({
        data: {
          taskId: comment.taskId,
          actorId: userId,
          type: 'COMMENT_UPDATED',
          details: { commentId },
        },
      });

      return updated;
    });
  }

  async removeComment(commentId: number, userId: number) {
    const comment = await this.prisma.taskComment.findFirst({
      where: {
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
          select: { teamId: true },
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
          details: { commentId },
        },
      });
    });

    return { message: 'Comment deleted successfully' };
  }

  async findActivity(taskId: number, userId: number) {
    await this.getAccessibleTask(taskId, userId);

    return this.prisma.taskActivity.findMany({
      where: { taskId },
      include: {
        actor: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
