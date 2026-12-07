import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { FamilyMember } from '../../entities/index.js';
import type { AuthedRequest } from '../types.js';

export const CurrentMembership = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): FamilyMember => {
    const request = ctx.switchToHttp().getRequest<AuthedRequest>();
    return request.membership as FamilyMember;
  },
);
