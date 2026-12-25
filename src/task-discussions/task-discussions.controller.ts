import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { TaskDiscussionsService } from './task-discussions.service.js';
import { RequirePermissions } from '../authorization/decorators/permissions.decorator.js';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { UpdateCommentDto } from './dto/update-comment.dto.js';
import { ActivityQueryDto } from './dto/activity-query.dto.js';

@Controller()
export class TaskDiscussionsController {
  constructor(private readonly discussionsService: TaskDiscussionsService) {}

  @Post('tasks/:taskId/comments')
  @RequirePermissions('tasks:comment')
  createComment(
    @Param('taskId', ParseIntPipe) taskId: number,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCommentDto,
  ) {
    return this.discussionsService.createComment(taskId, user.id, dto);
  }

  @Get('tasks/:taskId/comments')
  @RequirePermissions('tasks:read')
  findComments(
    @Param('taskId', ParseIntPipe) taskId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.discussionsService.findComments(taskId, user.id);
  }

  @Patch('comments/:commentId')
  @RequirePermissions('tasks:comment')
  updateComment(
    @Param('commentId', ParseIntPipe) commentId: number,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateCommentDto,
  ) {
    return this.discussionsService.updateComment(commentId, user.id, dto);
  }

  @Delete('comments/:commentId')
  @RequirePermissions('tasks:comment')
  removeComment(
    @Param('commentId', ParseIntPipe) commentId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.discussionsService.removeComment(commentId, user.id);
  }

  @Get('activity')
  @RequirePermissions('tasks:read')
  findWorkspaceActivity(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ActivityQueryDto,
  ) {
    return this.discussionsService.findWorkspaceActivity(user.id, query);
  }

  @Get('teams/:teamId/activity')
  @RequirePermissions('tasks:read')
  findTeamActivity(
    @Param('teamId', ParseIntPipe) teamId: number,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ActivityQueryDto,
  ) {
    return this.discussionsService.findWorkspaceActivity(user.id, {
      ...query,
      teamId,
    });
  }

  @Get('tasks/:taskId/activity')
  @RequirePermissions('tasks:read')
  findActivity(
    @Param('taskId', ParseIntPipe) taskId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.discussionsService.findActivity(taskId, user.id);
  }
}
