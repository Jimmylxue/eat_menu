import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type { WishDto } from '@eatmenu/shared';
import { toUserBrief } from '../../common/serializers.js';
import { Dish, Wish } from '../../entities/index.js';
import { DishesService } from '../dishes/dishes.service.js';
import type {
  CreateWishDto,
  UpdateWishStatusDto,
  WishListQueryDto,
} from './wishes.dto.js';

@Injectable()
export class WishesService {
  constructor(
    @InjectRepository(Wish) private readonly wishes: Repository<Wish>,
    private readonly dishesService: DishesService,
  ) {}

  async list(familyId: string, query: WishListQueryDto): Promise<WishDto[]> {
    const wishes = await this.wishes.find({
      where: query.status
        ? { familyId, status: query.status }
        : { familyId },
      relations: { createdBy: true, acceptedDish: true },
      order: { createdAt: 'DESC' },
    });

    return wishes.map((wish) => this.toDto(wish));
  }

  async create(
    familyId: string,
    userId: string,
    dto: CreateWishDto,
  ): Promise<WishDto> {
    const wish = this.wishes.create({
      familyId,
      title: dto.title,
      note: dto.note ?? null,
      status: 'OPEN',
      createdById: userId,
      acceptedDishId: null,
    });
    await this.wishes.save(wish);
    return this.getById(familyId, wish.id);
  }

  async updateStatus(
    familyId: string,
    wishId: string,
    dto: UpdateWishStatusDto,
  ): Promise<WishDto> {
    const wish = await this.loadWish(familyId, wishId);
    wish.status = dto.status;
    await this.wishes.save(wish);
    return this.getById(familyId, wishId);
  }

  async convert(
    familyId: string,
    userId: string,
    wishId: string,
  ): Promise<WishDto> {
    const wish = await this.loadWish(familyId, wishId);
    if (wish.status === 'DONE') {
      throw new ConflictException('这个心愿已经完成了');
    }

    const dish = await this.dishesService.createFromWish(
      familyId,
      userId,
      wish.title,
      wish.note,
    );

    wish.status = 'DONE';
    wish.acceptedDishId = dish.id;
    await this.wishes.save(wish);

    return this.getById(familyId, wishId);
  }

  private async getById(familyId: string, wishId: string): Promise<WishDto> {
    const wish = await this.loadWish(familyId, wishId);
    return this.toDto(wish);
  }

  private async loadWish(familyId: string, wishId: string): Promise<Wish> {
    const wish = await this.wishes.findOne({
      where: { id: wishId, familyId },
      relations: { createdBy: true, acceptedDish: true },
    });
    if (!wish) throw new NotFoundException('心愿不存在');
    return wish;
  }

  private toDto(wish: Wish): WishDto {
    return {
      id: wish.id,
      title: wish.title,
      note: wish.note,
      status: wish.status,
      createdBy: toUserBrief(wish.createdBy),
      acceptedDishId: wish.acceptedDishId,
      acceptedDish: wish.acceptedDish
        ? {
            id: wish.acceptedDish.id,
            name: wish.acceptedDish.name,
            category: wish.acceptedDish.category,
            imagePath: wish.acceptedDish.imagePath,
          }
        : null,
      createdAt: wish.createdAt.toISOString(),
      updatedAt: wish.updatedAt.toISOString(),
    };
  }
}
