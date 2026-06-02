import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { Role } from '../enums/role.enum';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('users')
export class UsersController {
  @Get('profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN)
  getProfile(@Req() req: Request) {
    return req.user;
  }
}