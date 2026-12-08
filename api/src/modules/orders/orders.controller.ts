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
import type { OrderDto } from '@eatmenu/shared';
import { CurrentMembership } from '../../common/decorators/current-membership.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { FamilyMemberGuard } from '../../common/guards/family-member.guard.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import type { FamilyMember, User } from '../../entities/index.js';
import {
  CreateOrderDto,
  OrderListQueryDto,
  UpdateOrderItemStatusDto,
} from './orders.dto.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
@UseGuards(JwtAuthGuard, FamilyMemberGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  list(
    @CurrentMembership() membership: FamilyMember,
    @Query() query: OrderListQueryDto,
  ): Promise<OrderDto[]> {
    return this.ordersService.list(membership.familyId, query);
  }

  @Get(':id')
  detail(
    @CurrentMembership() membership: FamilyMember,
    @Param('id') id: string,
  ): Promise<OrderDto> {
    return this.ordersService.getById(membership.familyId, id);
  }

  @Post()
  @HttpCode(201)
  create(
    @CurrentMembership() membership: FamilyMember,
    @CurrentUser() user: User,
    @Body() dto: CreateOrderDto,
  ): Promise<OrderDto> {
    return this.ordersService.create(
      membership.familyId,
      user.id,
      dto,
    );
  }

  @Patch('items/:itemId/status')
  updateItemStatus(
    @CurrentMembership() membership: FamilyMember,
    @CurrentUser() user: User,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateOrderItemStatusDto,
  ): Promise<OrderDto> {
    return this.ordersService.updateItemStatus(
      membership.familyId,
      itemId,
      user.id,
      dto,
    );
  }
}
