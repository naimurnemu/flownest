import { Controller, Get } from '@nestjs/common';
import { RequirePermissions } from '../authorization/decorators/permissions.decorator.js';
import { PermissionsService } from './permissions.service.js';

@Controller('permissions')
@RequirePermissions('roles:manage')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Get()
  findAll() {
    return this.permissionsService.findAll();
  }
}
