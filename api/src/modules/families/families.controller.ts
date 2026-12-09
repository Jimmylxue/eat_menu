import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { FamilyDto, FamilyMemberDto } from '@eatmenu/shared';
import { CurrentMembership } from '../../common/decorators/current-membership.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { FamilyMemberGuard } from '../../common/guards/family-member.guard.js';
import { FamilyOwnerGuard } from '../../common/guards/family-owner.guard.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import type { FamilyMember, User } from '../../entities/index.js';
import {
  CreateFamilyDto,
  JoinFamilyDto,
  ResetMemberPasswordDto,
  UpdateFamilyDto,
} from './families.dto.js';
import { FamiliesService } from './families.service.js';

@Controller('families')
export class FamiliesController {
  constructor(private readonly familiesService: FamiliesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(201)
  create(
    @CurrentUser() user: User,
    @Body() dto: CreateFamilyDto,
  ): Promise<FamilyDto> {
    return this.familiesService.create(user.id, dto.name);
  }

  @Post('join')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  join(
    @CurrentUser() user: User,
    @Body() dto: JoinFamilyDto,
  ): Promise<FamilyDto> {
    return this.familiesService.join(user.id, dto.inviteCode);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard, FamilyMemberGuard)
  getMine(@CurrentMembership() membership: FamilyMember): Promise<FamilyDto> {
    return this.familiesService.getMine(membership.familyId);
  }

  @Get('members')
  @UseGuards(JwtAuthGuard, FamilyMemberGuard)
  async getMembers(
    @CurrentMembership() membership: FamilyMember,
  ): Promise<FamilyMemberDto[]> {
    const family = await this.familiesService.getMine(membership.familyId);
    return family.members;
  }

  @Patch('mine')
  @UseGuards(JwtAuthGuard, FamilyMemberGuard, FamilyOwnerGuard)
  rename(
    @CurrentMembership() membership: FamilyMember,
    @Body() dto: UpdateFamilyDto,
  ): Promise<FamilyDto> {
    return this.familiesService.rename(membership.familyId, dto.name);
  }

  @Post('invite-code')
  @UseGuards(JwtAuthGuard, FamilyMemberGuard, FamilyOwnerGuard)
  @HttpCode(200)
  regenerateInvite(
    @CurrentMembership() membership: FamilyMember,
  ): Promise<FamilyDto> {
    return this.familiesService.regenerateInviteCode(membership.familyId);
  }

  @Patch('members/:id/password')
  @UseGuards(JwtAuthGuard, FamilyMemberGuard, FamilyOwnerGuard)
  @HttpCode(204)
  async resetMemberPassword(
    @CurrentMembership() membership: FamilyMember,
    @Param('id') id: string,
    @Body() dto: ResetMemberPasswordDto,
  ): Promise<void> {
    await this.familiesService.resetMemberPassword(
      membership.familyId,
      id,
      dto.newPassword,
    );
  }

  @Delete('members/:id')
  @UseGuards(JwtAuthGuard, FamilyMemberGuard, FamilyOwnerGuard)
  @HttpCode(204)
  async removeMember(
    @CurrentMembership() membership: FamilyMember,
    @Param('id') id: string,
  ): Promise<void> {
    await this.familiesService.removeMember(membership.familyId, id);
  }

  @Post('leave')
  @UseGuards(JwtAuthGuard)
  @HttpCode(204)
  async leave(@CurrentUser() user: User): Promise<void> {
    await this.familiesService.leave(user.id);
  }

  @Delete('mine')
  @UseGuards(JwtAuthGuard, FamilyMemberGuard, FamilyOwnerGuard)
  @HttpCode(204)
  async dissolve(
    @CurrentMembership() membership: FamilyMember,
  ): Promise<void> {
    await this.familiesService.dissolve(membership.familyId);
  }
}
