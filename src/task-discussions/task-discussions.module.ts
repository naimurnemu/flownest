import { Module } from '@nestjs/common';
import { TaskDiscussionsController } from './task-discussions.controller.js';
import { TaskDiscussionsService } from './task-discussions.service.js';


@Module({
  controllers: [TaskDiscussionsController],
  providers: [TaskDiscussionsService],
})
export class TaskDiscussionsModule {}