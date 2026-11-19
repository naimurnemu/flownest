import { Injectable, NotFoundException } from '@nestjs/common';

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
      status: 'completed',
    },
  ];

  findAll(status?: string) {
    if (!status) return this.projects;
    return this.projects.filter((project) => project.status === status);
  }

  findById(id: number) {
    const project = this.projects.find((project) => project.id === id);

    if (!project) throw new NotFoundException("Project not found");

    return project;
  }

  create(body: any) {
    return body;
  }
}
