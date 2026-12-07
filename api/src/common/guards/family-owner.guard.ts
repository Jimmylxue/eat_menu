import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthedRequest } from '../types.js';

@Injectable()
export class FamilyOwnerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    if (!request.membership || request.membership.role !== 'OWNER') {
      throw new ForbiddenException('只有家庭创建者可以执行此操作');
    }
    return true;
  }
}
