import { Controller, Get, UseGuards } from '@nestjs/common';
import type { HomeDto } from '@eatmenu/shared';
import { CurrentMembership } from '../../common/decorators/current-membership.decorator.js';
import { FamilyMemberGuard } from '../../common/guards/family-member.guard.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import type { FamilyMember } from '../../entities/index.js';
import { HomeService } from './home.service.js';

@Controller('home')
@UseGuards(JwtAuthGuard, FamilyMemberGuard)
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @Get()
  getHome(@CurrentMembership() membership: FamilyMember): Promise<HomeDto> {
    return this.homeService.getHome(
      membership.familyId,
      membership.family.inviteCode,
    );
  }
}
