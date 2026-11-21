import { Injectable } from '@nestjs/common';
import { ProjectsService } from '../projects/projects.service.js';

@Injectable()
export class TasksService {
  constructor(private readonly projectService: ProjectsService) {}

  // getProject() {
  //   return this.projectService.findAll();
  // }

  // findProjectById(id: number) {
  //   return this.projectService
  //     .findAll()
  //     .find((project) => project.id === id)
  // }
}
