import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { FamilyMember } from '../../entities/index.js';
import type { AuthedRequest } from '../types.js';

@Injectable()
export class FamilyMemberGuard implements CanActivate {
  constructor(
    @InjectRepository(FamilyMember)
    private readonly members: Repository<FamilyMember>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    if (!request.user) {
      throw new ForbiddenException('请先登录');
    }

    const membership = await this.members.findOne({
      where: { userId: request.user.id },
      relations: { family: true },
    });

    if (!membership) {
      throw new ForbiddenException('还没有加入家庭');
    }

    request.membership = membership;
    return true;
  }
}
