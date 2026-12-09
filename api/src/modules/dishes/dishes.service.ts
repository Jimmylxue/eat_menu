import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, type Repository } from 'typeorm';
import type {
  CookRecordDto,
  DishCategory,
  DishDetailDto,
  DishDto,
  DishIngredientDto,
  DishRecognitionDto,
  DishSort,
} from '@eatmenu/shared';
import { recognizeDishFromImage } from '../../common/dish-vision.js';
import {
  CookRecord,
  Dish,
  DishIngredient,
  Ingredient,
} from '../../entities/index.js';
import {
  dateInAppTimeZone,
  daysSince,
  isIsoDate,
} from '../../common/dates.js';
import { weightedPick } from '../../common/random.js';
import { toUserBrief } from '../../common/serializers.js';
import type {
  DishFormDto,
  DishListQueryDto,
  DishIngredientInputDto,
  RandomDishesQueryDto,
} from './dishes.dto.js';

interface DishStats {
  cookedCount: number;
  lastCookedOn: string | null;
}

interface DishLoadOptions {
  search?: string;
  category?: DishCategory;
  tag?: string;
  sort?: DishSort;
}

@Injectable()
export class DishesService {
  constructor(
    @InjectRepository(Dish) private readonly dishes: Repository<Dish>,
    @InjectRepository(DishIngredient)
    private readonly dishIngredients: Repository<DishIngredient>,
    @InjectRepository(Ingredient)
    private readonly ingredients: Repository<Ingredient>,
    @InjectRepository(CookRecord)
    private readonly cookRecords: Repository<CookRecord>,
  ) {}

  async list(
    familyId: string,
    query: DishListQueryDto = {},
  ): Promise<DishDto[]> {
    return this.loadDishDtos(familyId, {
      search: query.search,
      category: query.category,
      tag: query.tag,
      sort: query.sort ?? 'RECENT',
    });
  }

  async getDetail(familyId: string, dishId: string): Promise<DishDetailDto> {
    const dish = await this.loadDishEntity(familyId, dishId);
    const [dishDto, recentCooks] = await Promise.all([
      this.toDishDto(dish),
      this.cookRecords.find({
        where: { dishId },
        relations: { createdBy: true },
        order: { cookedOn: 'DESC', createdAt: 'DESC' },
        take: 10,
      }),
    ]);

    const today = dateInAppTimeZone();
    const cookedToday = await this.cookRecords.exists({
      where: { dishId, cookedOn: today },
    });

    const recentCookDtos: CookRecordDto[] = recentCooks.map((record) => ({
      id: record.id,
      cookedOn: record.cookedOn,
      source: record.source,
      createdBy: toUserBrief(record.createdBy),
    }));

    return {
      ...dishDto,
      recentCooks: recentCookDtos,
      cookedToday,
    };
  }

  async recognizeDish(
    file: { buffer: Buffer; mimetype: string } | undefined,
  ): Promise<DishRecognitionDto> {
    return recognizeDishFromImage(file);
  }

  async create(
    familyId: string,
    userId: string,
    dto: DishFormDto,
    imagePath: string | null = null,
  ): Promise<DishDetailDto> {
    const ingredientRows = await this.validateIngredients(
      familyId,
      dto.ingredients ?? [],
    );

    const dish = this.dishes.create({
      familyId,
      name: dto.name,
      category: dto.category,
      tags: dto.tags ?? [],
      description: dto.description ?? '',
      imagePath,
      archived: false,
      createdById: userId,
      updatedById: userId,
    });

    await this.dishes.manager.transaction(async (manager) => {
      const saved = await manager.save(dish);
      if (ingredientRows.length > 0) {
        await manager.insert(
          DishIngredient,
          ingredientRows.map((row) => ({
            ...row,
            dishId: saved.id,
          })),
        );
      }
    });

    return this.getDetail(familyId, dish.id);
  }

  async update(
    familyId: string,
    userId: string,
    dishId: string,
    dto: DishFormDto,
    imagePath: string | null | undefined,
  ): Promise<DishDetailDto> {
    const dish = await this.loadDishEntity(familyId, dishId);
    const ingredientRows =
      dto.ingredients === undefined
        ? undefined
        : await this.validateIngredients(familyId, dto.ingredients);

    await this.dishes.manager.transaction(async (manager) => {
      dish.name = dto.name;
      dish.category = dto.category;
      if (dto.description !== undefined) dish.description = dto.description;
      if (dto.tags !== undefined) dish.tags = dto.tags;
      if (imagePath !== undefined) dish.imagePath = imagePath;
      dish.updatedById = userId;

      await manager.save(dish);

      if (ingredientRows !== undefined) {
        await manager.delete(DishIngredient, { dishId });
        if (ingredientRows.length > 0) {
          await manager.insert(
            DishIngredient,
            ingredientRows.map((row) => ({
              ...row,
              dishId,
            })),
          );
        }
      }
    });

    return this.getDetail(familyId, dishId);
  }

  async getImagePath(familyId: string, dishId: string): Promise<string | null> {
    const dish = await this.loadDishEntity(familyId, dishId);
    return dish.imagePath;
  }

  async archive(familyId: string, dishId: string): Promise<DishDetailDto> {
    const dish = await this.loadDishEntity(familyId, dishId);
    dish.archived = true;
    await this.dishes.save(dish);
    return this.getDetail(familyId, dishId);
  }

  async restore(familyId: string, dishId: string): Promise<DishDetailDto> {
    const dish = await this.loadDishEntity(familyId, dishId);
    dish.archived = false;
    await this.dishes.save(dish);
    return this.getDetail(familyId, dishId);
  }

  async cook(
    familyId: string,
    userId: string,
    dishId: string,
    cookedOn?: string,
  ): Promise<DishDetailDto> {
    await this.loadDishEntity(familyId, dishId);
    const date = cookedOn ?? dateInAppTimeZone();
    if (!isIsoDate(date)) throw new BadRequestException('日期格式不正确');
    if (date > dateInAppTimeZone()) {
      throw new BadRequestException('不能记录未来的日期');
    }

    const existing = await this.cookRecords.findOne({
      where: { dishId, cookedOn: date, source: 'MANUAL' },
    });

    if (!existing) {
      await this.cookRecords.save(
        this.cookRecords.create({
          familyId,
          dishId,
          cookedOn: date,
          source: 'MANUAL',
          createdById: userId,
        }),
      );
    }

    return this.getDetail(familyId, dishId);
  }

  async random(
    familyId: string,
    query: RandomDishesQueryDto = {},
  ): Promise<DishDto[]> {
    const all = await this.loadDishDtos(familyId, { sort: 'RECENT' });
    const categories = query.categories ?? [];
    const excludeRecentDays = query.excludeRecentDays ?? 3;
    const count = query.count ?? 1;

    const candidates = all.filter((dish) => {
      if (categories.length > 0 && !categories.includes(dish.category)) {
        return false;
      }
      if (
        excludeRecentDays > 0 &&
        dish.daysSinceCooked !== null &&
        dish.daysSinceCooked < excludeRecentDays
      ) {
        return false;
      }
      return true;
    });

    return weightedPick(
      candidates,
      (dish) => {
        if (dish.daysSinceCooked === null) return 365;
        return Math.max(7, dish.daysSinceCooked + 7);
      },
      count,
    );
  }

  async createFromWish(
    familyId: string,
    userId: string,
    title: string,
    note: string | null,
  ): Promise<DishDto> {
    const dish = this.dishes.create({
      familyId,
      name: title,
      category: 'OTHER',
      tags: [],
      description: note ?? '',
      imagePath: null,
      archived: false,
      createdById: userId,
      updatedById: userId,
    });
    await this.dishes.save(dish);
    const loaded = await this.loadDishEntity(familyId, dish.id);
    return this.toDishDto(loaded);
  }

  private async loadDishDtos(
    familyId: string,
    options: DishLoadOptions,
  ): Promise<DishDto[]> {
    const qb = this.dishes
      .createQueryBuilder('dish')
      .leftJoinAndSelect('dish.createdBy', 'createdBy')
      .leftJoinAndSelect('dish.updatedBy', 'updatedBy')
      .where('dish.familyId = :familyId', { familyId })
      .andWhere('dish.archived = false');

    if (options.search) {
      qb.andWhere(
        '(dish.name LIKE :search OR dish.description LIKE :search)',
        { search: `%${options.search}%` },
      );
    }
    if (options.category) {
      qb.andWhere('dish.category = :category', {
        category: options.category,
      });
    }
    if (options.tag) {
      qb.andWhere('JSON_CONTAINS(dish.tags, :tagJson)', {
        tagJson: JSON.stringify(options.tag),
      });
    }

    if (options.sort === 'RECENT' || !options.sort) {
      qb.orderBy('dish.createdAt', 'DESC');
    }

    const dishes = await qb.getMany();
    const dtos = await Promise.all(dishes.map((dish) => this.toDishDto(dish)));

    if (options.sort === 'OLDEST_COOKED') {
      dtos.sort((a, b) => {
        if (a.lastCookedOn === null && b.lastCookedOn === null) {
          return b.createdAt.localeCompare(a.createdAt);
        }
        if (a.lastCookedOn === null) return -1;
        if (b.lastCookedOn === null) return 1;
        return a.lastCookedOn.localeCompare(b.lastCookedOn);
      });
    } else if (options.sort === 'MOST_COOKED') {
      dtos.sort(
        (a, b) =>
          b.cookedCount - a.cookedCount ||
          (a.lastCookedOn ?? '').localeCompare(b.lastCookedOn ?? ''),
      );
    }

    return dtos;
  }

  private async loadDishEntity(
    familyId: string,
    dishId: string,
  ): Promise<Dish> {
    const dish = await this.dishes.findOne({
      where: { id: dishId, familyId },
      relations: { createdBy: true, updatedBy: true },
    });
    if (!dish) throw new NotFoundException('菜品不存在');
    return dish;
  }

  private async toDishDto(dish: Dish): Promise<DishDto> {
    const [links, stats] = await Promise.all([
      this.dishIngredients.find({
        where: { dishId: dish.id },
        relations: { ingredient: true },
        order: { sort: 'ASC' },
      }),
      this.loadStats(dish.id),
    ]);

    const dishIngredientDtos: DishIngredientDto[] = links.map((link) => ({
      id: link.id,
      ingredientId: link.ingredientId,
      name: link.ingredient.name,
      category: link.ingredient.category,
      quantity: link.quantity,
      unit: link.unit,
      note: link.note,
      sort: link.sort,
    }));

    const today = dateInAppTimeZone();
    const days = stats.lastCookedOn
      ? daysSince(stats.lastCookedOn, today)
      : null;

    return {
      id: dish.id,
      name: dish.name,
      category: dish.category,
      description: dish.description,
      tags: dish.tags,
      imagePath: dish.imagePath,
      archived: dish.archived,
      createdBy: toUserBrief(dish.createdBy),
      updatedBy: toUserBrief(dish.updatedBy),
      cookedCount: stats.cookedCount,
      lastCookedOn: stats.lastCookedOn,
      daysSinceCooked: days,
      dishIngredients: dishIngredientDtos,
      createdAt: dish.createdAt.toISOString(),
      updatedAt: dish.updatedAt.toISOString(),
    };
  }

  private async loadStats(dishId: string): Promise<DishStats> {
    const raw = await this.cookRecords
      .createQueryBuilder('record')
      .select('record.dishId', 'dishId')
      .addSelect('COUNT(*)', 'count')
      .addSelect('MAX(record.cookedOn)', 'lastCookedOn')
      .where('record.dishId = :dishId', { dishId })
      .groupBy('record.dishId')
      .getRawOne<{ dishId: string; count: string; lastCookedOn: string | null }>();

    return {
      cookedCount: raw ? Number(raw.count) : 0,
      lastCookedOn: raw?.lastCookedOn ?? null,
    };
  }

  private async validateIngredients(
    familyId: string,
    rows: DishIngredientInputDto[],
  ): Promise<
    Array<{
      ingredientId: string;
      quantity: number | null;
      unit: string | null;
      note: string | null;
      sort: number;
    }>
  > {
    const ids = rows.map((row) => row.ingredientId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('同一种食材不能重复添加');
    }

    if (ids.length > 0) {
      const found = await this.ingredients.find({
        where: { familyId, id: In(ids) },
        select: { id: true },
      });
      if (found.length !== ids.length) {
        throw new BadRequestException('有食材不存在或不属于当前家庭');
      }
    }

    return rows.map((row, index) => ({
      ingredientId: row.ingredientId,
      quantity: row.quantity ?? null,
      unit: row.unit?.trim() || null,
      note: row.note?.trim() || null,
      sort: index,
    }));
  }
}
