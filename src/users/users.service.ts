import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from '../auth/auth.service.js';
import { AppMailService } from '../mail/app-mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AssignRoleDto } from './dto/assign-role.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly appMailService: AppMailService,
  ) {}

  private generateTemporaryPassword(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    const bytes = randomBytes(8);
    let suffix = '';
    for (const byte of bytes) {
      suffix += alphabet[byte % alphabet.length];
    }
    return `Flow@${suffix}`;
  }

  async findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        jobTitle: true,
        location: true,
        isActive: true,
        role: { select: { id: true, name: true } },
        _count: {
          select: {
            managedTeams: true,
            teamMembership: true,
            assignedTasks: true,
          },
        },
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
        avatarUrl: true,
        gender: true,
        dateOfBirth: true,
        phone: true,
        jobTitle: true,
        location: true,
        bio: true,
        isActive: true,
        role: { select: { id: true, name: true } },
        _count: {
          select: {
            managedTeams: true,
            teamMembership: true,
            assignedTasks: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');

    return user;
  }

  async createByAdmin(dto: CreateUserDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const role = dto.roleId
      ? await this.prisma.role.findUnique({ where: { id: dto.roleId } })
      : await this.prisma.role.findUnique({
          where: { name: dto.roleName?.trim().toLowerCase() || 'member' },
        });

    if (!role) {
      throw new NotFoundException('Selected role was not found');
    }

    const plainPassword = dto.password?.trim() || this.generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(plainPassword, 12);

    const createdUser = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        fullName: dto.fullName.trim(),
        passwordHash,
        roleId: role.id,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        role: { select: { id: true, name: true } },
        _count: {
          select: {
            managedTeams: true,
            teamMembership: true,
            assignedTasks: true,
          },
        },
        createdAt: true,
      },
    });

    const { resetUrl } = await this.authService.buildPasswordResetLink(
      createdUser.id,
      createdUser.email,
      passwordHash,
      86400,
    );

    const loginUrl = `${this.authService.getClientOrigin()}/login`;
    const emailSent = await this.appMailService.sendWelcomeAccountEmail({
      to: createdUser.email,
      fullName: createdUser.fullName,
      roleName: createdUser.role.name,
      temporaryPassword: plainPassword,
      loginUrl,
      resetPasswordUrl: resetUrl,
    });

    return {
      user: createdUser,
      emailSent,
      message: emailSent
        ? `Account created for ${createdUser.email}. Welcome credentials and password reset link have been emailed.`
        : `Account created for ${createdUser.email}, though email delivery could not be completed.`,
    };
  }

  async sendPasswordReset(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        passwordHash: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.isActive) {
      throw new BadRequestException(
        'Activate this user account before sending a password reset link',
      );
    }

    const { resetUrl } = await this.authService.buildPasswordResetLink(
      user.id,
      user.email,
      user.passwordHash,
      86400,
    );

    const { emailSent } = await this.appMailService.sendPasswordResetEmail({
      to: user.email,
      fullName: user.fullName,
      resetPasswordUrl: resetUrl,
    });

    return {
      emailSent,
      message: `Password reset instructions sent to ${user.email}.`,
    };
  }

  async assignRole(userId: number, dto: AssignRoleDto, actorId: number) {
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
        isActive: true,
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
      data: {
        isActive: dto.isActive,
        ...(!dto.isActive ? { refreshTokenHash: null } : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        role: { select: { id: true, name: true } },
      },
    });
  }

  async remove(userId: number, actorId: number) {
    if (userId === actorId) {
      throw new ForbiddenException('You cannot remove your own account');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true,
        _count: {
          select: {
            managedTeams: true,
            createdTasks: true,
            taskComments: true,
            taskActivities: true,
            taskEdits: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role.name === 'admin' && user.isActive) {
      const adminCount = await this.prisma.user.count({
        where: {
          isActive: true,
          role: { name: 'admin' },
        },
      });

      if (adminCount <= 1) {
        throw new ConflictException('Cannot remove the last active admin');
      }
    }

    if (user._count.managedTeams > 0) {
      throw new ConflictException(
        'This account manages active teams. Reassign or delete their teams first, or deactivate the account instead.',
      );
    }

    const hasTaskHistory =
      user._count.createdTasks > 0 ||
      user._count.taskComments > 0 ||
      user._count.taskActivities > 0 ||
      user._count.taskEdits > 0;

    if (hasTaskHistory) {
      throw new ConflictException(
        'This account has recorded project activity. Change their role or deactivate the account to preserve project history.',
      );
    }

    await this.prisma.$transaction([
      this.prisma.task.updateMany({
        where: { assigneeId: userId },
        data: { assigneeId: null },
      }),
      this.prisma.task.updateMany({
        where: { lastEditedById: userId },
        data: { lastEditedById: null },
      }),
      this.prisma.notification.deleteMany({
        where: { userId },
      }),
      this.prisma.teamInvitation.deleteMany({
        where: {
          OR: [{ inviterId: userId }, { inviteeId: userId }],
        },
      }),
      this.prisma.teamMember.deleteMany({
        where: { userId },
      }),
      this.prisma.user.delete({
        where: { id: userId },
      }),
    ]);

    return {
      message: `${user.fullName} has been removed from the workspace.`,
    };
  }
}
