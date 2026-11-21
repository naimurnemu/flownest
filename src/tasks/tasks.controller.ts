import Joi from 'joi';
import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { TasksService } from './tasks.service.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  // @Get('project/:id')
  // getProject(@Param('id', ParseIntPipe) id: number) {
  //   return this.tasksService.findProjectById(id);
  // }
}
