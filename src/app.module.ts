import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from '@nestjs/config';
import { envValidationSchema } from './config/env.validation.js';
import { ProjectsModule } from './projects/projects.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { LoggerMiddleware } from './common/middleware/logger/logger.middleware.js';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ResponseInterceptor } from './common/interceptors/response/response.interceptor.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { AccessControlModule } from './access-control/access-control.module.js';
import { TeamsModule } from './teams/teams.module.js';
import { InvitationsModule } from './invitations/invitations.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { TaskDiscussionsModule } from './task-discussions/task-discussions.module.js';
import { AppMailModule } from './mail/app-mail.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

// Distributed tracing, auto-correlated logs, request/job metrics, error
// telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
// then run `npx @nestjs/observe link` to write your key pair into .env.
// ObserveModule.forRoot({
//       appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
//       appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
//       serviceId: 'flownest',
//     }),

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),
    AppMailModule,
    AuthModule,
    ProjectsModule,
    TasksModule,
    TaskDiscussionsModule,
    PrismaModule,
    UsersModule,
    AccessControlModule,
    TeamsModule,
    InvitationsModule,
    NotificationsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('projects');
  }
}
