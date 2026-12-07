import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { User } from '../../entities/index.js';
import { SESSION_COOKIE } from '../constants.js';
import type { AuthedRequest } from '../types.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const token = request.cookies?.[SESSION_COOKIE] as string | undefined;

    if (!token) {
      throw new UnauthorizedException('请先登录');
    }

    let payload: { sub: string; sv?: number };
    try {
      payload = await this.jwtService.verifyAsync<{ sub: string; sv?: number }>(
        token,
      );
    } catch {
      throw new UnauthorizedException('登录已过期，请重新登录');
    }

    const user = await this.users.findOne({ where: { id: payload.sub } });
    if (!user) {
      throw new UnauthorizedException('账号不存在');
    }
    if (payload.sv !== user.sessionVersion) {
      throw new UnauthorizedException('登录状态已失效，请重新登录');
    }

    request.user = user;
    return true;
  }
}
