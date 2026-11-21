import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    const adapter = new PrismaPg({
      connectionString: process.env.PRISMA_DB_CONNECTION_STRING!,
    });

    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }
}
