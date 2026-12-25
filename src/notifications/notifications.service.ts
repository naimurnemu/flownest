import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationsGateway } from './notifications.gateway.js';
import { NotificationQueryDto } from './dto/notification-query.dto.js';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: NotificationsGateway,
  ) {}

  async findAll(userId: number, query: NotificationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const [notifications, total, unreadCount] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),

      this.prisma.notification.count({
        where: { userId },
      }),

      this.prisma.notification.count({
        where: {
          userId,
          readAt: null,
        },
      }),
    ]);

    const pagination = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };

    return {
      items: notifications,
      pagination,
      pegination: pagination,
      unreadCount,
    };
  }

  async getUnreadCount(userId: number) {
    const count = await this.prisma.notification.count({
      where: {
        userId,
        readAt: null,
      },
    });

    return { unreadCount: count };
  }

  async markAsRead(id: number, userId: number) {
    const notification = await this.prisma.notification.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    if (notification.readAt) {
      return notification;
    }

    return this.prisma.notification.update({
      where: { id },
      data: {
        readAt: new Date(),
      },
    });
  }

  async markAllAsRead(userId: number) {
    const result = await this.prisma.notification.updateMany({
      where: {
        userId,
        readAt: null,
      },
      data: {
        readAt: new Date(),
      },
    });

    return {
      message: 'Notifications marked as read',
      updatedCount: result.count,
    };
  }

  // Persist first, then send the real-time event.
  async create(
    userId: number,
    data: {
      type:
        | 'TEAM_INVITATION'
        | 'TEAM_INVITATION_ACCEPTED'
        | 'TEAM_INVITATION_REJECTED'
        | 'TEAM_MEMBER_REMOVED';
      title: string;
      message: string;
      data?: object;
    },
  ) {
    const notification = await this.prisma.notification.create({
      data: {
        userId,
        ...data,
      },
    });

    this.gateway.emitNotification(userId, notification);

    return notification;
  }
}
