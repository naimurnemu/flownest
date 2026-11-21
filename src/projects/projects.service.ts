import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProjectDto } from './dto/create-project.dto.js';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(status?: string) {
    if (!status) return this.prisma.project.findMany();
    return {};
  }

  findById(id: number) {
    // const project = this.projects.find((project) => project.id === id);

    // if (!project) throw new NotFoundException('Project not found');

    return {};
  }

  create(data: CreateProjectDto) {
    return this.prisma.project.create({
      data,
    });
  }
}
