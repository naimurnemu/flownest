import {
  ConflictException,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AssignRoleDto } from './dto/assign-role.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        role: { select: { id: true, name: true } },
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        role: { select: { id: true, name: true } },
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');

    return user;
  }

  async assignRole(
    userId: number,
    dto: AssignRoleDto,
    actorId: number,
  ) {
    if (userId === actorId) {
      throw new ForbiddenException('You cannot change your own role');
    }

    const [user, role] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        include: { role: true },
      }),
      this.prisma.role.findUnique({
        where: { id: dto.roleId },
      }),
    ]);

    if (!user) throw new NotFoundException('User not found');
    if (!role) throw new NotFoundException('Role not found');

    if (user.role.name === 'admin' && role.name !== 'admin') {
      const adminCount = await this.prisma.user.count({
        where: {
          isActive: true,
          role: { name: 'admin' },
        },
      });

      if (adminCount <= 1) {
        throw new ConflictException('Cannot demote the last active admin');
      }
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { roleId: role.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: { select: { id: true, name: true } },
      },
    });
  }

  async updateStatus(
    userId: number,
    dto: UpdateUserStatusDto,
    actorId: number,
  ) {
    if (userId === actorId && !dto.isActive) {
      throw new ForbiddenException('You cannot deactivate yourself');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!user) throw new NotFoundException('User not found');

    if (user.isActive && !dto.isActive && user.role.name === 'admin') {
      const adminCount = await this.prisma.user.count({
        where: {
          isActive: true,
          role: { name: 'admin' },
        },
      });

      if (adminCount <= 1) {
        throw new ConflictException('Cannot deactivate the last active admin');
      }
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { isActive: dto.isActive },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        role: { select: { name: true } },
      },
    });
  }
}