import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ADMIN_COOKIE } from '../../common/constants.js';
import { env } from '../../config/env.js';

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!env.admin.username || !env.admin.password) {
      throw new UnauthorizedException('后台未启用');
    }
    const request = context.switchToHttp().getRequest();
    const token: unknown = request?.cookies?.[ADMIN_COOKIE];
    if (typeof token !== 'string' || !token) {
      throw new UnauthorizedException('请先登录后台');
    }
    try {
      const payload = await this.jwtService.verifyAsync<{
        role?: string;
        username?: string;
      }>(token);
      if (
        payload.role === 'ADMIN' &&
        payload.username === env.admin.username
      ) {
        return true;
      }
    } catch {
      // fall through to unauthorized
    }
    throw new UnauthorizedException('管理员登录已失效，请重新登录');
  }
}
