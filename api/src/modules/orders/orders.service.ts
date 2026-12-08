import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, type Repository } from 'typeorm';
import type { OrderDto } from '@eatmenu/shared';
import { dateInAppTimeZone } from '../../common/dates.js';
import { toUserBrief } from '../../common/serializers.js';
import {
  CookRecord,
  Dish,
  MealOrder,
  OrderItem,
} from '../../entities/index.js';
import type {
  CreateOrderDto,
  OrderListQueryDto,
  UpdateOrderItemStatusDto,
} from './orders.dto.js';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(MealOrder)
    private readonly orders: Repository<MealOrder>,
    @InjectRepository(OrderItem)
    private readonly orderItems: Repository<OrderItem>,
    @InjectRepository(Dish) private readonly dishes: Repository<Dish>,
    @InjectRepository(CookRecord)
    private readonly cookRecords: Repository<CookRecord>,
  ) {}

  async create(
    familyId: string,
    requesterId: string,
    dto: CreateOrderDto,
  ): Promise<OrderDto> {
    const ids = dto.items.map((item) => item.dishId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('同一道菜不能重复添加');
    }

    const dishes = await this.dishes.find({
      where: { familyId, id: In(ids) },
      select: { id: true, archived: true },
    });
    if (dishes.length !== ids.length) {
      throw new BadRequestException('有菜品不存在或不属于当前家庭');
    }
    if (dishes.some((dish) => dish.archived)) {
      throw new BadRequestException('已归档的菜品不能点');
    }

    const order = this.orders.create({
      familyId,
      requesterId,
      note: dto.note ?? null,
      status: 'PENDING',
    });

    const orderId = await this.orders.manager.transaction(async (manager) => {
      const saved = await manager.save(order);
      await manager.insert(
        OrderItem,
        dto.items.map((item) => ({
          orderId: saved.id,
          dishId: item.dishId,
          note: item.note ?? null,
          status: 'PENDING' as const,
        })),
      );
      return saved.id;
    });

    return this.getById(familyId, orderId);
  }

  async list(
    familyId: string,
    query: OrderListQueryDto,
  ): Promise<OrderDto[]> {
    const qb = this.orders
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.requester', 'requester')
      .leftJoinAndSelect('order.items', 'item')
      .leftJoinAndSelect('item.dish', 'dish')
      .where('order.familyId = :familyId', { familyId });

    if (query.scope === 'upcoming') {
      qb.andWhere('order.status = :pending', { pending: 'PENDING' });
    } else if (query.scope === 'history') {
      qb.andWhere('order.status IN (:historyStatuses)', {
        historyStatuses: ['COOKED', 'CANCELLED'],
      });
    }
    qb.orderBy('order.createdAt', 'DESC');

    if (query.limit) {
      qb.limit(query.limit);
    }

    const rows = await qb.getMany();
    return rows.map((row) => this.toDto(row));
  }

  async getById(familyId: string, orderId: string): Promise<OrderDto> {
    const row = await this.loadOrder(familyId, orderId);
    return this.toDto(row);
  }

  async updateItemStatus(
    familyId: string,
    itemId: string,
    actorId: string,
    dto: UpdateOrderItemStatusDto,
  ): Promise<OrderDto> {
    const orderId = await this.orders.manager.transaction(async (manager) => {
      const found = await manager.findOne(OrderItem, {
        where: { id: itemId },
      });
      if (!found) throw new NotFoundException('这道菜已经不在点菜单里了');

      const order = await manager.findOne(MealOrder, {
        where: { id: found.orderId, familyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!order) throw new NotFoundException('这道菜已经不在点菜单里了');

      const item = await manager.findOne(OrderItem, {
        where: { id: itemId },
      });
      if (!item || item.status !== 'PENDING') {
        throw new ConflictException('这道菜已经处理过了');
      }

      await manager.update(OrderItem, item.id, { status: dto.status });
      if (dto.status === 'COOKED') {
        await manager.insert(CookRecord, {
          familyId,
          dishId: item.dishId,
          cookedOn: dateInAppTimeZone(),
          source: 'ORDER' as const,
          createdById: actorId,
        });
      }

      const pendingLeft = await manager.count(OrderItem, {
        where: { orderId: item.orderId, status: 'PENDING' },
      });
      if (pendingLeft === 0) {
        const cookedCount = await manager.count(OrderItem, {
          where: { orderId: item.orderId, status: 'COOKED' },
        });
        await manager.update(MealOrder, item.orderId, {
          status: cookedCount > 0 ? 'COOKED' : 'CANCELLED',
        });
      }

      return item.orderId;
    });

    return this.getById(familyId, orderId);
  }

  private async loadOrder(
    familyId: string,
    orderId: string,
  ): Promise<MealOrder> {
    const order = await this.orders
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.requester', 'requester')
      .leftJoinAndSelect('order.items', 'item')
      .leftJoinAndSelect('item.dish', 'dish')
      .where('order.id = :orderId', { orderId })
      .andWhere('order.familyId = :familyId', { familyId })
      .getOne();

    if (!order) throw new NotFoundException('订单不存在');
    return order;
  }

  private toDto(order: MealOrder): OrderDto {
    return {
      id: order.id,
      requester: toUserBrief(order.requester),
      note: order.note,
      status: order.status,
      items: order.items.map((item) => ({
        id: item.id,
        dishId: item.dishId,
        note: item.note,
        status: item.status,
        dish: {
          id: item.dish.id,
          name: item.dish.name,
          category: item.dish.category,
          imagePath: item.dish.imagePath,
        },
      })),
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
    };
  }
}
