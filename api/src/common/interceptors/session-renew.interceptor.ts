import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Response } from 'express';
import type { Observable } from 'rxjs';
import { SESSION_COOKIE } from '../constants.js';
import { env } from '../../config/env.js';
import type { AuthedRequest } from '../types.js';

/**
 * 登录态滑动续期：已登录的请求如果距上次签发超过阈值（默认 1 天），
 * 自动换发新 token 并重写 cookie，效果是「一直在用就一直保持 30 天有效」。
 */
@Injectable()
export class SessionRenewInterceptor implements NestInterceptor {
  constructor(private readonly jwtService: JwtService) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    if (request.user) {
      this.maybeRenew(context, request);
    }
    return next.handle();
  }

  private maybeRenew(
    context: ExecutionContext,
    request: AuthedRequest,
  ): void {
    const token = request.cookies?.[SESSION_COOKIE] as string | undefined;
    if (!token) return;

    const payload = this.jwtService.decode(token) as {
      sub?: string;
      sv?: number;
      iat?: number;
    } | null;
    if (!payload?.sub || payload.sv === undefined) return;

    const issuedAt = payload.iat ?? 0;
    const now = Math.floor(Date.now() / 1000);
    if (now - issuedAt < env.sessionRenewAfterHours * 3600) return;

    const fresh = this.jwtService.sign({ sub: payload.sub, sv: payload.sv });
    const response = context.switchToHttp().getResponse<Response>();
    response.cookie(SESSION_COOKIE, fresh, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.cookieSecure,
      maxAge: env.sessionDays * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }
}
