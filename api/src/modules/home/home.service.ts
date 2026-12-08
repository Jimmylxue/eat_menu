import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type { HomeDto, MostCookedDto } from '@eatmenu/shared';
import {
  dateInAppTimeZone,
  firstDayOfMonth,
} from '../../common/dates.js';
import { CookRecord, FamilyMember } from '../../entities/index.js';
import { DishesService } from '../dishes/dishes.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { ShoppingService } from '../shopping/shopping.service.js';

@Injectable()
export class HomeService {
  constructor(
    private readonly dishesService: DishesService,
    private readonly ordersService: OrdersService,
    private readonly shoppingService: ShoppingService,
    @InjectRepository(CookRecord)
    private readonly cookRecords: Repository<CookRecord>,
    @InjectRepository(FamilyMember)
    private readonly members: Repository<FamilyMember>,
  ) {}

  async getHome(familyId: string, inviteCode: string): Promise<HomeDto> {
    const today = dateInAppTimeZone();

    const [allDishes, pendingOrders, memberCount, monthlyCounts, shopping] =
      await Promise.all([
        this.dishesService.list(familyId, { sort: 'RECENT' }),
        this.ordersService.list(familyId, { scope: 'upcoming' }),
        this.members.count({ where: { familyId } }),
        this.monthlyCookCounts(familyId, today),
        this.shoppingService.getCurrent(familyId),
      ]);

    const longTimeNoEat = [...allDishes]
      .filter(
        (dish) =>
          dish.daysSinceCooked === null || dish.daysSinceCooked >= 30,
      )
      .sort((a, b) => {
        if (a.lastCookedOn === null && b.lastCookedOn === null) return 0;
        if (a.lastCookedOn === null) return -1;
        if (b.lastCookedOn === null) return 1;
        return a.lastCookedOn.localeCompare(b.lastCookedOn);
      })
      .slice(0, 8);

    const recentlyAdded = [...allDishes]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6);

    const dishById = new Map(allDishes.map((dish) => [dish.id, dish]));
    const mostCookedThisMonth: MostCookedDto[] = monthlyCounts
      .map((row) => {
        const dish = dishById.get(row.dishId);
        if (!dish) return null;
        return { dish, count: Number(row.count) };
      })
      .filter((row): row is MostCookedDto => row !== null)
      .slice(0, 3);

    return {
      today,
      pendingOrders,
      shoppingItems: (shopping?.items ?? [])
        .filter((item) => item.status === 'PENDING')
        .map((item) => ({
          id: item.id,
          name: item.name,
          buyNote: item.buyNote,
        })),
      longTimeNoEat,
      recentlyAdded,
      mostCookedThisMonth,
      memberCount,
      inviteCode,
    };
  }

  private async monthlyCookCounts(
    familyId: string,
    today: string,
  ): Promise<Array<{ dishId: string; count: string }>> {
    return this.cookRecords
      .createQueryBuilder('record')
      .select('record.dishId', 'dishId')
      .addSelect('COUNT(*)', 'count')
      .where('record.familyId = :familyId', { familyId })
      .andWhere('record.cookedOn >= :start', {
        start: firstDayOfMonth(today),
      })
      .groupBy('record.dishId')
      .orderBy('count', 'DESC')
      .limit(10)
      .getRawMany<{ dishId: string; count: string }>();
  }
}
