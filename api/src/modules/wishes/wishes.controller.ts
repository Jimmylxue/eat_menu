import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { WishDto } from '@eatmenu/shared';
import { CurrentMembership } from '../../common/decorators/current-membership.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { FamilyMemberGuard } from '../../common/guards/family-member.guard.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import type { FamilyMember, User } from '../../entities/index.js';
import { WishesService } from './wishes.service.js';
import {
  CreateWishDto,
  UpdateWishStatusDto,
  WishListQueryDto,
} from './wishes.dto.js';

@Controller('wishes')
@UseGuards(JwtAuthGuard, FamilyMemberGuard)
export class WishesController {
  constructor(private readonly wishesService: WishesService) {}

  @Get()
  list(
    @CurrentMembership() membership: FamilyMember,
    @Query() query: WishListQueryDto,
  ): Promise<WishDto[]> {
    return this.wishesService.list(membership.familyId, query);
  }

  @Post()
  @HttpCode(201)
  create(
    @CurrentMembership() membership: FamilyMember,
    @CurrentUser() user: User,
    @Body() dto: CreateWishDto,
  ): Promise<WishDto> {
    return this.wishesService.create(
      membership.familyId,
      user.id,
      dto,
    );
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentMembership() membership: FamilyMember,
    @Param('id') id: string,
    @Body() dto: UpdateWishStatusDto,
  ): Promise<WishDto> {
    return this.wishesService.updateStatus(
      membership.familyId,
      id,
      dto,
    );
  }

  @Post(':id/convert')
  convert(
    @CurrentMembership() membership: FamilyMember,
    @CurrentUser() user: User,
    @Param('id') id: string,
  ): Promise<WishDto> {
    return this.wishesService.convert(
      membership.familyId,
      user.id,
      id,
    );
  }
}
