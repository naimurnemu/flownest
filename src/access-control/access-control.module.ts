import { Module } from '@nestjs/common';
import { RolesController } from './roles.controller.js';
import { PermissionsController } from './permissions.controller.js';
import { RolesService } from './roles.service.js';
import { PermissionsService } from './permissions.service.js';

@Module({
  controllers: [RolesController, PermissionsController],
  providers: [RolesService, PermissionsService],
})
export class AccessControlModule {}
