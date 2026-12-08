import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import type { ShoppingListDto } from '@eatmenu/shared';
import { toUserBrief } from '../../common/serializers.js';
import {
  Ingredient,
  ShoppingItem,
  ShoppingOrder,
} from '../../entities/index.js';
import type {
  AddShoppingItemDto,
  UpdateShoppingItemDto,
} from './shopping.dto.js';

@Injectable()
export class ShoppingService {
  constructor(
    @InjectRepository(ShoppingOrder)
    private readonly orders: Repository<ShoppingOrder>,
    @InjectRepository(ShoppingItem)
    private readonly items: Repository<ShoppingItem>,
    @InjectRepository(Ingredient)
    private readonly ingredients: Repository<Ingredient>,
  ) {}

  async getCurrent(familyId: string): Promise<ShoppingListDto | null> {
    const order = await this.loadOpenOrder(familyId);
    return order ? this.toDto(order) : null;
  }

  async history(familyId: string, limit = 10): Promise<ShoppingListDto[]> {
    const rows = await this.orders.find({
      where: { familyId, status: 'COMPLETED' },
      relations: {
        items: { createdBy: true, boughtBy: true },
        createdBy: true,
        completedBy: true,
      },
      order: { completedAt: 'DESC', createdAt: 'DESC' },
      take: limit,
    });
    return rows.map((row) => this.toDto(row));
  }

  async addItem(
    familyId: string,
    userId: string,
    dto: AddShoppingItemDto,
  ): Promise<ShoppingListDto> {
    await this.orders.manager.transaction(async (manager) => {
      const ingredient = await manager.findOne(Ingredient, {
        where: { id: dto.ingredientId, familyId },
      });
      if (!ingredient) throw new NotFoundException('食材不存在');

      let order = await manager.findOne(ShoppingOrder, {
        where: { familyId, status: 'OPEN' },
      });
      if (!order) {
        order = await manager.save(
          manager.create(ShoppingOrder, {
            familyId,
            status: 'OPEN',
            createdById: userId,
          }),
        );
      }

      const existing = await manager.findOne(ShoppingItem, {
        where: { orderId: order.id, ingredientId: ingredient.id },
      });
      if (existing) {
        await manager.update(ShoppingItem, existing.id, {
          name: ingredient.name,
          buyNote: dto.buyNote ?? null,
          status: 'PENDING',
          boughtById: null,
          boughtAt: null,
        });
      } else {
        await manager.insert(ShoppingItem, {
          orderId: order.id,
          ingredientId: ingredient.id,
          name: ingredient.name,
          buyNote: dto.buyNote ?? null,
          status: 'PENDING' as const,
          createdById: userId,
        });
      }
    });

    const current = await this.getCurrent(familyId);
    if (!current) throw new NotFoundException('买菜单创建失败');
    return current;
  }

  async removeItem(
    familyId: string,
    itemId: string,
  ): Promise<ShoppingListDto | null> {
    await this.orders.manager.transaction(async (manager) => {
      const item = await this.loadOpenItem(manager, familyId, itemId);
      if (item.status !== 'PENDING') {
        throw new ConflictException('这个食材已经买到了');
      }
      await manager.delete(ShoppingItem, item.id);
      const left = await manager.count(ShoppingItem, {
        where: { orderId: item.orderId },
      });
      if (left === 0) {
        await manager.delete(ShoppingOrder, item.orderId);
      }
    });
    return this.getCurrent(familyId);
  }

  async markBought(
    familyId: string,
    itemId: string,
    userId: string,
  ): Promise<ShoppingListDto> {
    await this.orders.manager.transaction(async (manager) => {
      const item = await this.loadOpenItem(manager, familyId, itemId);
      if (item.status !== 'PENDING') {
        throw new ConflictException('这个食材已经处理过了');
      }
      await manager.update(ShoppingItem, item.id, {
        status: 'BOUGHT',
        boughtById: userId,
        boughtAt: new Date(),
      });
    });
    const current = await this.getCurrent(familyId);
    if (!current) throw new NotFoundException('买菜单不存在');
    return current;
  }

  async complete(familyId: string, userId: string): Promise<void> {
    const order = await this.loadOpenOrder(familyId);
    if (!order) throw new NotFoundException('没有进行中的买菜单');
    await this.orders.update(order.id, {
      status: 'COMPLETED',
      completedById: userId,
      completedAt: new Date(),
    });
  }

  private async loadOpenOrder(
    familyId: string,
  ): Promise<ShoppingOrder | null> {
    return this.orders.findOne({
      where: { familyId, status: 'OPEN' },
      relations: {
        items: { createdBy: true, boughtBy: true },
        createdBy: true,
        completedBy: true,
      },
    });
  }

  private async loadOpenItem(
    manager: EntityManager,
    familyId: string,
    itemId: string,
  ): Promise<ShoppingItem> {
    const item = await manager.findOne(ShoppingItem, {
      where: { id: itemId },
      relations: { order: true },
    });
    if (
      !item ||
      item.order.familyId !== familyId ||
      item.order.status !== 'OPEN'
    ) {
      throw new NotFoundException('这趟买菜单里已经没有这个食材了');
    }
    return item;
  }

  private toDto(order: ShoppingOrder): ShoppingListDto {
    return {
      id: order.id,
      status: order.status,
      createdAt: order.createdAt.toISOString(),
      completedAt: order.completedAt ? order.completedAt.toISOString() : null,
      createdBy: toUserBrief(order.createdBy),
      completedBy: order.completedBy
        ? toUserBrief(order.completedBy)
        : null,
      items: [...order.items]
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .map((item) => ({
          id: item.id,
          ingredientId: item.ingredientId,
          name: item.name,
          buyNote: item.buyNote,
          status: item.status,
          addedBy: toUserBrief(item.createdBy),
          boughtBy: item.boughtBy ? toUserBrief(item.boughtBy) : null,
          boughtAt: item.boughtAt ? item.boughtAt.toISOString() : null,
        })),
    };
  }
}
