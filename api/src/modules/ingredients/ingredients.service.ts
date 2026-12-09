import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import {
  INGREDIENT_CATEGORIES,
  type BatchCreateIngredientsResultDto,
  type IngredientCategory,
  type IngredientDto,
  type IngredientRecognitionDto,
} from '@eatmenu/shared';
import { toUserBrief } from '../../common/serializers.js';
import { isDuplicateEntry } from '../../common/db-errors.js';
import { env } from '../../config/env.js';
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

const VISION_API_URL =
  'https://open.bigmodel.cn/api/paas/v4/chat/completions';

const RECOGNIZE_PROMPT =
  '你是家庭食材识别助手。请识别图片里所有可用于做饭的食材（蔬菜、肉类、蛋、水产、豆制品、主食、调料等），忽略厨具和餐具。' +
  '只输出一个 JSON 数组，不要 markdown，不要额外文字：\n' +
  '[{"name":"番茄","category":"VEGETABLE"}]\n' +
  '要求：name 用常见的中文食材名（最多 60 字）；category 只能是 VEGETABLE、MEAT、SEAFOOD、EGG_DAIRY、SOY、STAPLE、CONDIMENT、OTHER 之一；同名去重；最多 15 项；看不清就不要猜。';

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
    if (!file?.buffer?.length) {
      throw new BadRequestException('请上传一张食材图片');
    }
    const apiKey = env.vision.apiKey;
    if (!apiKey) {
      throw new ServiceUnavailableException(
        '识图服务未配置，请联系管理员设置 ZHIPU_API_KEY',
      );
    }

    const content = await this.callVisionApi(apiKey, file);
    const items = this.parseRecognizedItems(content);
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

  private async callVisionApi(
    apiKey: string,
    file: { buffer: Buffer; mimetype: string },
  ): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch(VISION_API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: env.vision.model,
          temperature: 0.1,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'image_url',
                  image_url: {
                    url: `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
                  },
                },
                { type: 'text', text: RECOGNIZE_PROMPT },
              ],
            },
          ],
        }),
      });
      if (!response.ok) {
        throw new BadGatewayException('识图服务暂时不可用，请稍后重试');
      }
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: unknown } }>;
      };
      return data.choices?.[0]?.message?.content;
    } catch (error) {
      if (error instanceof BadGatewayException) throw error;
      throw new BadGatewayException('图片识别失败，请稍后重试');
    } finally {
      clearTimeout(timer);
    }
  }

  private parseRecognizedItems(
    content: unknown,
  ): Array<{ name: string; category: IngredientCategory }> {
    const text =
      typeof content === 'string'
        ? content
        : Array.isArray(content)
          ? content
              .map((part) => (part as { text?: string })?.text ?? '')
              .join('')
          : '';
    const matched = text.match(/\[[\s\S]*\]/);
    if (!matched) {
      throw new BadGatewayException('没能识别出食材，换张清晰的图片试试');
    }
    let raw: unknown;
    try {
      raw = JSON.parse(matched[0]);
    } catch {
      throw new BadGatewayException('没能识别出食材，换张清晰的图片试试');
    }
    if (!Array.isArray(raw)) {
      throw new BadGatewayException('没能识别出食材，换张清晰的图片试试');
    }

    const seen = new Set<string>();
    const items: Array<{ name: string; category: IngredientCategory }> = [];
    for (const entry of raw) {
      if (!entry || typeof entry !== 'object') continue;
      const name =
        typeof (entry as { name?: unknown }).name === 'string'
          ? (entry as { name: string }).name.trim()
          : '';
      if (!name || name.length > 60) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const rawCategory = (entry as { category?: unknown }).category;
      const category =
        typeof rawCategory === 'string' &&
        (INGREDIENT_CATEGORIES as readonly string[]).includes(rawCategory)
          ? (rawCategory as IngredientCategory)
          : 'OTHER';
      items.push({ name, category });
      if (items.length >= 20) break;
    }
    if (items.length === 0) {
      throw new BadGatewayException('没能识别出食材，换张清晰的图片试试');
    }
    return items;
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
