import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { MeDto, UserDto } from '@eatmenu/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { SESSION_COOKIE } from '../../common/constants.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { env } from '../../config/env.js';
import type { User } from '../../entities/index.js';
import {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  UpdateProfileDto,
} from './auth.dto.js';
import { AuthService } from './auth.service.js';

const SESSION_MAX_AGE = env.sessionDays * 24 * 60 * 60 * 1000;

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @HttpCode(201)
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MeDto> {
    const { me, token } = await this.authService.register(dto);
    this.setSessionCookie(res, token);
    return me;
  }

  @Post('login')
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MeDto> {
    const { me, token } = await this.authService.login(dto);
    this.setSessionCookie(res, token);
    return me;
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response): void {
    res.clearCookie(SESSION_COOKIE, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: env.cookieSecure,
    });
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: User): Promise<MeDto> {
    return this.authService.getMe(user.id);
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  updateProfile(
    @CurrentUser() user: User,
    @Body() dto: UpdateProfileDto,
  ): Promise<UserDto> {
    return this.authService.updateProfile(user.id, dto);
  }

  @Patch('password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(204)
  async changePassword(
    @CurrentUser() user: User,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const token = await this.authService.changePassword(user.id, dto);
    this.setSessionCookie(res, token);
  }

  private setSessionCookie(res: Response, token: string): void {
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.cookieSecure,
      maxAge: SESSION_MAX_AGE,
      path: '/',
    });
  }
}
