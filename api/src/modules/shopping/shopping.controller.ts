import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type {
  ShoppingCurrentDto,
  ShoppingListDto,
} from '@eatmenu/shared';
import { CurrentMembership } from '../../common/decorators/current-membership.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { FamilyMemberGuard } from '../../common/guards/family-member.guard.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import type { FamilyMember, User } from '../../entities/index.js';
import {
  AddShoppingItemDto,
  ShoppingHistoryQueryDto,
  UpdateShoppingItemDto,
} from './shopping.dto.js';
import { ShoppingService } from './shopping.service.js';

@Controller('shopping')
@UseGuards(JwtAuthGuard, FamilyMemberGuard)
export class ShoppingController {
  constructor(private readonly shoppingService: ShoppingService) {}

  @Get('current')
  async current(
    @CurrentMembership() membership: FamilyMember,
  ): Promise<ShoppingCurrentDto> {
    return { list: await this.shoppingService.getCurrent(membership.familyId) };
  }

  @Get('history')
  history(
    @CurrentMembership() membership: FamilyMember,
    @Query() query: ShoppingHistoryQueryDto,
  ): Promise<ShoppingListDto[]> {
    return this.shoppingService.history(membership.familyId, query.limit);
  }

  @Post('items')
  @HttpCode(201)
  addItem(
    @CurrentMembership() membership: FamilyMember,
    @CurrentUser() user: User,
    @Body() dto: AddShoppingItemDto,
  ): Promise<ShoppingListDto> {
    return this.shoppingService.addItem(membership.familyId, user.id, dto);
  }

  @Delete('items/:id')
  async removeItem(
    @CurrentMembership() membership: FamilyMember,
    @Param('id') id: string,
  ): Promise<ShoppingCurrentDto> {
    return {
      list: await this.shoppingService.removeItem(membership.familyId, id),
    };
  }

  @Patch('items/:id')
  markBought(
    @CurrentMembership() membership: FamilyMember,
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() dto: UpdateShoppingItemDto,
  ): Promise<ShoppingListDto> {
    return this.shoppingService.markBought(
      membership.familyId,
      id,
      user.id,
    );
  }

  @Post('complete')
  @HttpCode(204)
  async complete(
    @CurrentMembership() membership: FamilyMember,
    @CurrentUser() user: User,
  ): Promise<void> {
    await this.shoppingService.complete(membership.familyId, user.id);
  }
}
