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
import { RequirePermissions } from '../authorization/decorators/permissions.decorator.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { TasksService } from './tasks.service.js';

interface AuthenticatedUser {
  id: number;
}

@Controller()
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
  ) {}

  @Post('teams/:teamId/projects/:projectId/tasks')
  @RequirePermissions('tasks:create')
  create(
    @Param('teamId', ParseIntPipe) teamId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() dto: CreateTaskDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.create(
      teamId,
      projectId,
      dto,
      user.id,
    );
  }

  @Get('teams/:teamId/projects/:projectId/tasks')
  @RequirePermissions('tasks:read')
  findAll(
    @Param('teamId', ParseIntPipe) teamId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.findAll(
      teamId,
      projectId,
      user.id,
    );
  }

  @Get('tasks/:id')
  @RequirePermissions('tasks:read')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.findOne(id, user.id);
  }

  @Patch('tasks/:id')
  @RequirePermissions('tasks:update')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTaskDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.update(id, dto, user.id);
  }

  @Delete('tasks/:id')
  @RequirePermissions('tasks:delete')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.remove(id, user.id);
  }
}