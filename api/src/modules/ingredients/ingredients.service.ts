import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type {
  BatchCreateIngredientsResultDto,
  IngredientDto,
  IngredientRecognitionDto,
} from '@eatmenu/shared';
import { toUserBrief } from '../../common/serializers.js';
import { isDuplicateEntry } from '../../common/db-errors.js';
import { recognizeIngredientsFromImage } from '../../common/ingredient-vision.js';
import {
  DishIngredient,
  Ingredient,
  ShoppingItem,
} from '../../entities/index.js';
import type {
  BatchAddIngredientsDto,
  CreateIngredientDto,
  IngredientListQueryDto,
  UpdateIngredientDto,
} from './ingredients.dto.js';

@Injectable()
export class IngredientsService {
  constructor(
    @InjectRepository(Ingredient)
    private readonly ingredients: Repository<Ingredient>,
    @InjectRepository(DishIngredient)
    private readonly links: Repository<DishIngredient>,
    @InjectRepository(ShoppingItem)
    private readonly shoppingItems: Repository<ShoppingItem>,
  ) {}

  async list(
    familyId: string,
    query: IngredientListQueryDto,
  ): Promise<IngredientDto[]> {
    const qb = this.ingredients
      .createQueryBuilder('ingredient')
      .leftJoinAndSelect('ingredient.createdBy', 'createdBy')
      .where('ingredient.familyId = :familyId', { familyId });

    if (query.search) {
      qb.andWhere('ingredient.name LIKE :search', {
        search: `%${query.search}%`,
      });
    }
    if (query.category) {
      qb.andWhere('ingredient.category = :category', {
        category: query.category,
      });
    }

    const rows = await qb
      .orderBy('ingredient.category', 'ASC')
      .addOrderBy('ingredient.name', 'ASC')
      .getMany();

    const counts = await this.usageCounts(familyId);
    const pending = await this.pendingShoppingMap(familyId);
    return rows.map((row) =>
      this.toDto(row, counts.get(row.id) ?? 0, pending.get(row.id) ?? null),
    );
  }

  async create(
    familyId: string,
    userId: string,
    dto: CreateIngredientDto,
  ): Promise<IngredientDto> {
    const existing = await this.ingredients.findOne({
      where: { familyId, name: dto.name },
    });
    if (existing) throw new ConflictException('这个食材已经在食材库里了');

    const ingredient = this.ingredients.create({
      familyId,
      name: dto.name,
      category: dto.category ?? null,
      defaultUnit: dto.defaultUnit ?? null,
      note: dto.note ?? null,
      createdById: userId,
    });

    try {
      await this.ingredients.save(ingredient);
    } catch (error) {
      if (isDuplicateEntry(error)) {
        throw new ConflictException('这个食材已经在食材库里了');
      }
      throw error;
    }

    return this.getDto(familyId, ingredient.id);
  }

  async update(
    familyId: string,
    ingredientId: string,
    dto: UpdateIngredientDto,
  ): Promise<IngredientDto> {
    const ingredient = await this.ingredients.findOne({
      where: { id: ingredientId, familyId },
    });
    if (!ingredient) throw new NotFoundException('食材不存在');

    ingredient.name = dto.name;
    ingredient.category = dto.category ?? null;
    ingredient.defaultUnit = dto.defaultUnit ?? null;
    ingredient.note = dto.note ?? null;

    try {
      await this.ingredients.save(ingredient);
    } catch (error) {
      if (isDuplicateEntry(error)) {
        throw new ConflictException('这个食材已经在食材库里了');
      }
      throw error;
    }

    return this.getDto(familyId, ingredient.id);
  }

  async recognize(
    familyId: string,
    file: { buffer: Buffer; mimetype: string } | undefined,
  ): Promise<IngredientRecognitionDto> {
    const items = await recognizeIngredientsFromImage(file);
    const existing = await this.ingredients.find({
      where: { familyId },
      select: { name: true },
    });
    const existingNames = new Set(
      existing.map((row) => row.name.trim().toLowerCase()),
    );
    return {
      items: items.map((item) => ({
        name: item.name,
        category: item.category,
        exists: existingNames.has(item.name.toLowerCase()),
      })),
    };
  }

  async batchCreate(
    familyId: string,
    userId: string,
    dto: BatchAddIngredientsDto,
  ): Promise<BatchCreateIngredientsResultDto> {
    const created: IngredientDto[] = [];
    const skipped: string[] = [];
    for (const item of dto.items) {
      try {
        created.push(
          await this.create(familyId, userId, {
            name: item.name,
            category: item.category ?? null,
            defaultUnit: null,
            note: null,
          }),
        );
      } catch (error) {
        if (error instanceof ConflictException) {
          skipped.push(item.name);
          continue;
        }
        throw error;
      }
    }
    return { created, skipped };
  }

  async remove(familyId: string, ingredientId: string): Promise<void> {
    const ingredient = await this.ingredients.findOne({
      where: { id: ingredientId, familyId },
    });
    if (!ingredient) throw new NotFoundException('食材不存在');

    await this.ingredients.manager.transaction(async (manager) => {
      await manager.delete(DishIngredient, { ingredientId });
      await manager.delete(Ingredient, { id: ingredientId, familyId });
    });
  }

  private async getDto(
    familyId: string,
    ingredientId: string,
  ): Promise<IngredientDto> {
    const ingredient = await this.ingredients.findOne({
      where: { id: ingredientId, familyId },
      relations: { createdBy: true },
    });
    if (!ingredient) throw new NotFoundException('食材不存在');
    const counts = await this.usageCounts(familyId);
    const pending = await this.pendingShoppingMap(familyId);
    return this.toDto(
      ingredient,
      counts.get(ingredient.id) ?? 0,
      pending.get(ingredient.id) ?? null,
    );
  }

  private async pendingShoppingMap(
    familyId: string,
  ): Promise<Map<string, ShoppingItem>> {
    const rows = await this.shoppingItems
      .createQueryBuilder('item')
      .innerJoin('item.order', 'order')
      .where('order.familyId = :familyId', { familyId })
      .andWhere('order.status = :open', { open: 'OPEN' })
      .andWhere('item.status = :pending', { pending: 'PENDING' })
      .getMany();
    return new Map(
      rows
        .filter((row) => row.ingredientId !== null)
        .map((row) => [row.ingredientId as string, row]),
    );
  }

  private async usageCounts(familyId: string): Promise<Map<string, number>> {
    const raw = await this.links
      .createQueryBuilder('link')
      .innerJoin('link.dish', 'dish')
      .select('link.ingredientId', 'ingredientId')
      .addSelect('COUNT(*)', 'count')
      .where('dish.familyId = :familyId', { familyId })
      .groupBy('link.ingredientId')
      .getRawMany<{ ingredientId: string; count: string }>();

    return new Map(raw.map((row) => [row.ingredientId, Number(row.count)]));
  }

  private toDto(
    ingredient: Ingredient,
    usageCount: number,
    pendingShopping: ShoppingItem | null,
  ): IngredientDto {
    return {
      id: ingredient.id,
      name: ingredient.name,
      category: ingredient.category,
      defaultUnit: ingredient.defaultUnit,
      note: ingredient.note,
      needsBuy: pendingShopping !== null,
      buyNote: pendingShopping ? pendingShopping.buyNote : null,
      pendingShoppingItemId: pendingShopping ? pendingShopping.id : null,
      usageCount,
      createdBy: toUserBrief(ingredient.createdBy),
      createdAt: ingredient.createdAt.toISOString(),
    };
  }
}
