import {
  ConflictException,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { UpdateRolePermissionsDto } from './dto/update-role-permissions.dto.js';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.role.findMany({
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
        _count: {
          select: { users: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: {
        permissions: {
          include: { permission: true },
        },
        _count: { select: { users: true } },
      },
    });

    if (!role) throw new NotFoundException('Role not found');

    return role;
  }

  async create(dto: CreateRoleDto) {
    const existing = await this.prisma.role.findUnique({
      where: { name: dto.name },
    });

    if (existing) throw new ConflictException('Role already exists');

    return this.prisma.role.create({
      data: dto,
    });
  }

  async update(id: number, dto: UpdateRoleDto) {
    const role = await this.findOne(id);

    if (role.name === 'admin' && dto.name && dto.name !== 'admin') {
      throw new ForbiddenException('The admin role cannot be renamed');
    }

    if (dto.name && dto.name !== role.name) {
      const existing = await this.prisma.role.findUnique({
        where: { name: dto.name },
      });

      if (existing) throw new ConflictException('Role name already exists');
    }

    return this.prisma.role.update({
      where: { id },
      data: dto,
    });
  }

  async updatePermissions(id: number, dto: UpdateRolePermissionsDto) {
    const role = await this.findOne(id);

    if (role.name === 'admin') {
      throw new ForbiddenException('Admin permissions cannot be modified');
    }

    const permissions = await this.prisma.permission.findMany({
      where: { code: { in: dto.permissions } },
      select: { id: true, code: true },
    });

    if (permissions.length !== dto.permissions.length) {
      const foundCodes = new Set(permissions.map((p) => p.code));
      const missing = dto.permissions.filter((code) => !foundCodes.has(code));

      throw new NotFoundException(`Unknown permissions: ${missing.join(', ')}`);
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({
        where: { roleId: id },
      });

      if (permissions.length) {
        await tx.rolePermission.createMany({
          data: permissions.map((permission) => ({
            roleId: id,
            permissionId: permission.id,
          })),
        });
      }

      return tx.role.findUnique({
        where: { id },
        include: {
          roles: {
            include: { permission: true },
          },
        },
      });
    });
  }

  async remove(id: number) {
    const role = await this.findOne(id);

    if (role.name === 'admin') {
      throw new ForbiddenException('The admin role cannot be deleted');
    }

    if (role._count.users > 0) {
      throw new ConflictException(
        'Cannot delete a role assigned to users. Reassign those users first.',
      );
    }

    await this.prisma.role.delete({ where: { id } });

    return { message: 'Role deleted successfully' };
  }
}
