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
import { TaskDiscussionsService } from './task-discussions.service.js';
import { RequirePermissions } from '../authorization/decorators/permissions.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { UpdateCommentDto } from './dto/update-comment.dto.js';

@Controller()
export class TaskDiscussionsController {
  constructor(private readonly discussionsService: TaskDiscussionsService) {}

  @Post('tasks/:taskId/comments')
  @RequirePermissions('tasks:comment')
  createComment(
    @Param('taskId', ParseIntPipe) taskId: number,
    @CurrentUser('id') userId: number,
    @Body() dto: CreateCommentDto,
  ) {
    return this.discussionsService.createComment(taskId, userId, dto);
  }

  @Get('tasks/:taskId/comments')
  @RequirePermissions('tasks:read')
  findComments(
    @Param('taskId', ParseIntPipe) taskId: number,
    @CurrentUser('id') userId: number,
  ) {
    return this.discussionsService.findComments(taskId, userId);
  }

  @Patch('comments/:commentId')
  @RequirePermissions('tasks:comment')
  updateComment(
    @Param('commentId', ParseIntPipe) commentId: number,
    @CurrentUser('id') userId: number,
    @Body() dto: UpdateCommentDto,
  ) {
    return this.discussionsService.updateComment(commentId, userId, dto);
  }

  @Delete('comments/:commentId')
  @RequirePermissions('tasks:comment')
  removeComment(
    @Param('commentId', ParseIntPipe) commentId: number,
    @CurrentUser('id') userId: number,
  ) {
    return this.discussionsService.removeComment(commentId, userId);
  }

  @Get('activity')
  @RequirePermissions('tasks:read')
  findGlobalActivity(@CurrentUser('id') userId: number) {
    return this.discussionsService.findGlobalActivity(userId);
  }

  @Get('tasks/:taskId/activity')
  @RequirePermissions('tasks:read')
  findActivity(
    @Param('taskId', ParseIntPipe) taskId: number,
    @CurrentUser('id') userId: number,
  ) {
    return this.discussionsService.findActivity(taskId, userId);
  }
}
