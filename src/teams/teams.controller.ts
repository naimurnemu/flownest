import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { TeamsService } from './teams.service.js';
import { RequirePermissions } from '../authorization/decorators/permissions.decorator.js';
import { CreateTeamDto } from './dto/create-team.dto.js';
import { UpdateTeamDto } from './dto/update-team.dto.js';
import { UpdateTeamSectionsDto } from './dto/update-team-sections.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { LookupUserDto } from './dto/lookup-user.dto.js';

interface AuthenticatedUser {
  id: number;
  email: string;
  fullName: string;
  role: string | { name: string };
}

@Controller('teams')
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  @Post()
  @RequirePermissions('teams:create')
  create(@Body() dto: CreateTeamDto, @CurrentUser() user: AuthenticatedUser) {
    return this.teamsService.create(dto, user);
  }

  @Get('mine')
  @RequirePermissions('teams:read')
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.teamsService.findMine(user);
  }

  @Get('users/lookup')
  @RequirePermissions('users:search_by_email')
  lookupUser(
    @Query() query: LookupUserDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.teamsService.lookupUser(query.email, user);
  }

  @Get(':id')
  @RequirePermissions('teams:read')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.teamsService.findOne(id, user);
  }

  @Patch(':id')
  @RequirePermissions('teams:manage')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTeamDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.teamsService.update(id, dto, user);
  }

  @Delete(':id')
  @RequirePermissions('teams:manage')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.teamsService.remove(id, user);
  }

  @Patch(':id/sections')
  @RequirePermissions('teams:manage')
  updateSections(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTeamSectionsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.teamsService.updateBoardSections(id, dto, user);
  }

  @Delete(':id/members/:userId')
  @RequirePermissions('teams:manage')
  removeMember(
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.teamsService.removeMember(id, userId, user);
  }
}
