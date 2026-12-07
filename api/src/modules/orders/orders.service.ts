import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, type Repository } from 'typeorm';
import type { OrderDto } from '@eatmenu/shared';
import {
  addDays,
  dateInAppTimeZone,
  isIsoDate,
} from '../../common/dates.js';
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
  UpdateOrderStatusDto,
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
    const today = dateInAppTimeZone();
    if (!isIsoDate(dto.mealDate)) {
      throw new BadRequestException('用餐日期格式不正确');
    }
    if (dto.mealDate < today) {
      throw new BadRequestException('不能点过去的日期');
    }
    if (dto.mealDate > addDays(today, 30)) {
      throw new BadRequestException('最多只能提前 30 天点菜');
    }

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
      mealDate: dto.mealDate,
      mealType: dto.mealType,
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
      qb.orderBy('order.mealDate', 'ASC').addOrderBy('order.createdAt', 'ASC');
    } else if (query.scope === 'history') {
      qb.andWhere('order.status IN (:historyStatuses)', {
        historyStatuses: ['COOKED', 'CANCELLED'],
      });
      qb.orderBy('order.mealDate', 'DESC').addOrderBy(
        'order.createdAt',
        'DESC',
      );
    } else {
      qb.orderBy('order.mealDate', 'DESC').addOrderBy(
        'order.createdAt',
        'DESC',
      );
    }

    if (query.from) {
      if (!isIsoDate(query.from)) {
        throw new BadRequestException('开始日期格式不正确');
      }
      qb.andWhere('order.mealDate >= :from', { from: query.from });
    }
    if (query.to) {
      if (!isIsoDate(query.to)) {
        throw new BadRequestException('结束日期格式不正确');
      }
      qb.andWhere('order.mealDate <= :to', { to: query.to });
    }
    if (query.status) {
      qb.andWhere('order.status = :status', { status: query.status });
    }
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

  async updateStatus(
    familyId: string,
    orderId: string,
    actorId: string,
    dto: UpdateOrderStatusDto,
  ): Promise<OrderDto> {
    await this.orders.manager.transaction(async (manager) => {
      const order = await manager.findOne(MealOrder, {
        where: { id: orderId, familyId },
        relations: { items: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!order) throw new NotFoundException('订单不存在');
      if (order.status !== 'PENDING') {
        throw new ConflictException('这个订单已经处理过了');
      }

      if (dto.status === 'COOKED') {
        await manager.update(MealOrder, order.id, { status: 'COOKED' });
        if (order.items.length > 0) {
          await manager.insert(
            CookRecord,
            order.items.map((item) => ({
              familyId,
              dishId: item.dishId,
              cookedOn: order.mealDate,
              source: 'ORDER' as const,
              createdById: actorId,
            })),
          );
        }
      } else {
        await manager.update(MealOrder, order.id, { status: 'CANCELLED' });
      }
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
      mealDate: order.mealDate,
      mealType: order.mealType,
      note: order.note,
      status: order.status,
      items: order.items.map((item) => ({
        id: item.id,
        dishId: item.dishId,
        note: item.note,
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
