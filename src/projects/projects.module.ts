import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';
import { StaffGuard } from '../common/guards/staff/staff.guard.js';

@Module({
  controllers: [ProjectsController],
  providers: [ProjectsService, StaffGuard],
  exports: [ProjectsService],
})
export class ProjectsModule {}
