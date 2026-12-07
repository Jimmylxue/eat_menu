import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { User } from '../../entities/index.js';
import type { AuthedRequest } from '../types.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): User => {
    const request = ctx.switchToHttp().getRequest<AuthedRequest>();
    return request.user as User;
  },
);
