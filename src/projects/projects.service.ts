import { Injectable } from '@nestjs/common';

@Injectable()
export class ProjectsService {
  private projects = [
    {
      id: 1,
      name: 'FlowNest Backend',
      status: 'active',
    },
    {
      id: 2,
      name: 'FlowNest Frontend',
      status: 'active',
    },
  ];

  findAll() {
    return this.projects;
  }
}
