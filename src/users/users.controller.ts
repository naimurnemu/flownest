import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { RequirePermissions } from '../authorization/decorators/permissions.decorator.js';
import { AssignRoleDto } from './dto/assign-role.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @RequirePermissions('users:read')
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @RequirePermissions('users:read')
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }

  @RequirePermissions('users:manage')
  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.usersService.createByAdmin(dto);
  }

  @RequirePermissions('users:manage')
  @Post(':id/send-reset')
  sendPasswordReset(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.sendPasswordReset(id);
  }

  @RequirePermissions('users:manage')
  @Patch(':id/role')
  assignRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignRoleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.assignRole(id, dto, actor.id);
  }

  @RequirePermissions('users:manage')
  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.updateStatus(id, dto, actor.id);
  }

  @RequirePermissions('users:manage')
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.remove(id, actor.id);
  }
}
