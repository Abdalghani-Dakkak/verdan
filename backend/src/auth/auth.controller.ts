import { Body, Controller, Get, HttpCode, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { ChangePasswordDto, LoginDto } from './dto.js';
import { CurrentAdmin, JwtAuthGuard } from './jwt-auth.guard.js';
import type { AdminJwtPayload } from './jwt-auth.guard.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentAdmin() admin: AdminJwtPayload) {
    return this.auth.me(admin.sub);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('password')
  changePassword(@CurrentAdmin() admin: AdminJwtPayload, @Body() dto: ChangePasswordDto) {
    return this.auth.changePassword(admin.sub, dto.currentPassword, dto.newPassword);
  }
}
