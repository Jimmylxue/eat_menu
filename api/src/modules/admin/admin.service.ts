import { createHash, timingSafeEqual } from 'node:crypto';
import { connect as tlsConnect, type TLSSocket } from 'node:tls';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type {
  AdminCertDto,
  AdminDishItemDto,
  AdminFamilyItemDto,
  AdminIngredientDto,
  AdminOrderItemDto,
  AdminOverviewDto,
  AdminShoppingOrderDto,
  AdminUserItemDto,
  AdminBatchCreateIngredientsResultDto,
  DishDetailDto,
  DishRecognitionDto,
  IngredientRecognitionDto,
} from '@eatmenu/shared';
import { isDuplicateEntry } from '../../common/db-errors.js';
import { recognizeDishFromImage } from '../../common/dish-vision.js';
import { recognizeIngredientsFromImage } from '../../common/ingredient-vision.js';
import { env } from '../../config/env.js';
import { DishesService } from '../dishes/dishes.service.js';
import { UploadsService } from '../uploads/uploads.service.js';
import {
  Dish,
  DishIngredient,
  Family,
  FamilyMember,
  Ingredient,
  MealOrder,
  ShoppingOrder,
  User,
} from '../../entities/index.js';
import type {
  AdminBatchAddIngredientItemDto,
  AdminCreateDishDto,
  AdminCreateIngredientDto,
  AdminIngredientQueryDto,
  AdminLoginDto,
  AdminSearchQueryDto,
  AdminUpdateIngredientDto,
} from './admin.dto.js';

function safeEqual(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a).digest();
  const hashB = createHash('sha256').update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Family) private readonly families: Repository<Family>,
    @InjectRepository(FamilyMember)
    private readonly members: Repository<FamilyMember>,
    @InjectRepository(Dish) private readonly dishes: Repository<Dish>,
    @InjectRepository(DishIngredient)
    private readonly links: Repository<DishIngredient>,
    @InjectRepository(Ingredient)
    private readonly ingredients: Repository<Ingredient>,
    @InjectRepository(MealOrder)
    private readonly mealOrders: Repository<MealOrder>,
    @InjectRepository(ShoppingOrder)
    private readonly shoppingOrders: Repository<ShoppingOrder>,
    private readonly jwtService: JwtService,
    private readonly dishesService: DishesService,
    private readonly uploadsService: UploadsService,
  ) {}

  private ensureEnabled(): void {
    if (!env.admin.username || !env.admin.password) {
      throw new ForbiddenException(
        '后台未启用：请先在环境变量配置 ADMIN_USERNAME / ADMIN_PASSWORD',
      );
    }
  }

  async login(dto: AdminLoginDto): Promise<{ username: string; token: string }> {
    this.ensureEnabled();
    const valid =
      safeEqual(dto.username, env.admin.username) &&
      safeEqual(dto.password, env.admin.password);
    if (!valid) throw new UnauthorizedException('账号或密码不对');
    const token = await this.jwtService.signAsync(
      { role: 'ADMIN', username: dto.username },
      { expiresIn: '12h' },
    );
    return { username: dto.username, token };
  }

  async overview(): Promise<AdminOverviewDto> {
    const [families, users, dishes, ingredients, mealOrders, shoppingOrders] =
      await Promise.all([
        this.families.count(),
        this.users.count(),
        this.dishes.count(),
        this.ingredients.count(),
        this.mealOrders.count(),
        this.shoppingOrders.count(),
      ]);
    return { families, users, dishes, ingredients, mealOrders, shoppingOrders };
  }

  async listFamilies(): Promise<AdminFamilyItemDto[]> {
    const rows = await this.families.find({
      relations: { owner: true },
      order: { createdAt: 'DESC' },
      take: 200,
    });
    const counts = await this.members
      .createQueryBuilder('member')
      .select('member.familyId', 'familyId')
      .addSelect('COUNT(*)', 'count')
      .groupBy('member.familyId')
      .getRawMany<{ familyId: string; count: string }>();
    const countMap = new Map(counts.map((row) => [row.familyId, Number(row.count)]));
    return rows.map((family) => ({
      id: family.id,
      name: family.name,
      inviteCode: family.inviteCode,
      ownerNickname: family.owner.nickname,
      memberCount: countMap.get(family.id) ?? 0,
      createdAt: family.createdAt.toISOString(),
    }));
  }

  async listUsers(query: AdminSearchQueryDto): Promise<AdminUserItemDto[]> {
    const qb = this.users
      .createQueryBuilder('user')
      .leftJoin(FamilyMember, 'member', 'member.userId = user.id')
      .leftJoin(Family, 'family', 'family.id = member.familyId')
      .select('user.id', 'id')
      .addSelect('user.username', 'username')
      .addSelect('user.nickname', 'nickname')
      .addSelect('user.createdAt', 'createdAt')
      .addSelect('family.name', 'familyName')
      .orderBy('user.createdAt', 'DESC')
      .take(200);
    if (query.search) {
      qb.where('(user.username LIKE :search OR user.nickname LIKE :search)', {
        search: `%${query.search}%`,
      });
    }
    const rows = await qb.getRawMany<{
      id: string;
      username: string;
      nickname: string;
      createdAt: Date;
      familyName: string | null;
    }>();
    return rows.map((row) => ({
      id: row.id,
      username: row.username,
      nickname: row.nickname,
      familyName: row.familyName,
      createdAt: new Date(row.createdAt).toISOString(),
    }));
  }

  async listDishes(query: AdminSearchQueryDto): Promise<AdminDishItemDto[]> {
    const qb = this.dishes
      .createQueryBuilder('dish')
      .innerJoinAndSelect('dish.family', 'family')
      .innerJoinAndSelect('dish.createdBy', 'creator')
      .orderBy('dish.createdAt', 'DESC')
      .take(200);
    if (query.search) {
      qb.where('dish.name LIKE :search', { search: `%${query.search}%` });
    }
    const rows = await qb.getMany();
    return rows.map((dish) => ({
      id: dish.id,
      name: dish.name,
      category: dish.category,
      familyName: dish.family.name,
      archived: dish.archived,
      createdBy: dish.createdBy.nickname,
      createdAt: dish.createdAt.toISOString(),
    }));
  }

  async listOrders(): Promise<AdminOrderItemDto[]> {
    const rows = await this.mealOrders.find({
      relations: { requester: true, family: true, items: true },
      order: { createdAt: 'DESC' },
      take: 100,
    });
    return rows.map((order) => ({
      id: order.id,
      requester: order.requester.nickname,
      familyName: order.family.name,
      status: order.status,
      dishCount: order.items.length,
      createdAt: order.createdAt.toISOString(),
    }));
  }

  async listShoppingOrders(): Promise<AdminShoppingOrderDto[]> {    const rows = await this.shoppingOrders.find({
      relations: { family: true, items: true },
      order: { createdAt: 'DESC' },
      take: 100,
    });
    return rows.map((order) => ({
      id: order.id,
      familyName: order.family.name,
      status: order.status,
      itemCount: order.items.length,
      boughtCount: order.items.filter((item) => item.status === 'BOUGHT')
        .length,
      createdAt: order.createdAt.toISOString(),
      completedAt: order.completedAt ? order.completedAt.toISOString() : null,
    }));
  }

  async listIngredients(
    query: AdminIngredientQueryDto,
  ): Promise<AdminIngredientDto[]> {
    const qb = this.ingredients
      .createQueryBuilder('ingredient')
      .innerJoinAndSelect('ingredient.family', 'family')
      .orderBy('ingredient.createdAt', 'DESC')
      .take(300);
    if (query.search) {
      qb.andWhere('ingredient.name LIKE :search', {
        search: `%${query.search}%`,
      });
    }
    if (query.category) {
      if (query.category === 'OTHER') {
        qb.andWhere(
          '(ingredient.category = :category OR ingredient.category IS NULL)',
          { category: 'OTHER' },
        );
      } else {
        qb.andWhere('ingredient.category = :category', {
          category: query.category,
        });
      }
    }
    if (query.familyId) {
      qb.andWhere('ingredient.familyId = :familyId', {
        familyId: query.familyId,
      });
    }
    if (query.usage === 'used') {
      qb.andWhere(
        'EXISTS (SELECT 1 FROM dish_ingredients link WHERE link.ingredientId = ingredient.id)',
      );
    } else if (query.usage === 'unused') {
      qb.andWhere(
        'NOT EXISTS (SELECT 1 FROM dish_ingredients link WHERE link.ingredientId = ingredient.id)',
      );
    }
    const rows = await qb.getMany();
    const counts = await this.links
      .createQueryBuilder('link')
      .select('link.ingredientId', 'ingredientId')
      .addSelect('COUNT(*)', 'count')
      .groupBy('link.ingredientId')
      .getRawMany<{ ingredientId: string; count: string }>();
    const countMap = new Map(
      counts.map((row) => [row.ingredientId, Number(row.count)]),
    );
    return rows.map((ingredient) =>
      this.toIngredientDto(ingredient, countMap.get(ingredient.id) ?? 0),
    );
  }

  async listCerts(): Promise<AdminCertDto[]> {
    return Promise.all(env.certDomains.map((domain) => this.probeCert(domain)));
  }

  private probeCert(domain: string): Promise<AdminCertDto> {
    return new Promise((resolve) => {
      let socket: TLSSocket | undefined;
      let settled = false;
      const settle = (result: AdminCertDto) => {
        if (settled) return;
        settled = true;
        socket?.destroy();
        resolve(result);
      };

      socket = tlsConnect(
        { host: domain, port: 443, servername: domain, timeout: 5000 },
        () => {
          try {
            const cert = socket?.getPeerCertificate();
            const expiresAt = cert?.valid_to
              ? new Date(cert.valid_to)
              : null;
            if (!expiresAt || Number.isNaN(expiresAt.getTime())) {
              settle({
                domain,
                expiresAt: null,
                daysLeft: null,
                state: 'error',
                error: '无法解析证书有效期',
              });
              return;
            }
            const daysLeft = Math.floor(
              (expiresAt.getTime() - Date.now()) / 86_400_000,
            );
            settle({
              domain,
              expiresAt: expiresAt.toISOString(),
              daysLeft,
              state:
                daysLeft < 0
                  ? 'expired'
                  : daysLeft <= 30
                    ? 'expiring'
                    : 'valid',
              error: null,
            });
          } catch (error) {
            settle({
              domain,
              expiresAt: null,
              daysLeft: null,
              state: 'error',
              error: error instanceof Error ? error.message : '解析失败',
            });
          }
        },
      );
      socket.on('timeout', () =>
        settle({
          domain,
          expiresAt: null,
          daysLeft: null,
          state: 'error',
          error: '连接超时',
        }),
      );
      socket.on('error', (error) =>
        settle({
          domain,
          expiresAt: null,
          daysLeft: null,
          state: 'error',
          error: error.message,
        }),
      );
    });
  }

  async recognizeDish(
    file: { buffer: Buffer; mimetype: string } | undefined,
  ): Promise<DishRecognitionDto> {
    return recognizeDishFromImage(file);
  }

  async createDish(
    familyId: string,
    dto: AdminCreateDishDto,
    file?: { buffer: Buffer; mimetype: string; originalname: string },
  ): Promise<DishDetailDto> {
    const family = await this.families.findOne({ where: { id: familyId } });
    if (!family) throw new NotFoundException('家庭不存在');
    const imagePath = file
      ? await this.uploadsService.saveDishImage(
          file as Express.Multer.File,
          familyId,
        )
      : null;
    return this.dishesService.create(familyId, family.ownerId, dto, imagePath);
  }

  async recognizeIngredients(
    file: { buffer: Buffer; mimetype: string } | undefined,
    familyId?: string,
  ): Promise<IngredientRecognitionDto> {
    const items = await recognizeIngredientsFromImage(file);
    let existingNames = new Set<string>();
    if (familyId) {
      const family = await this.families.findOne({
        where: { id: familyId },
      });
      if (!family) throw new NotFoundException('家庭不存在');
      const rows = await this.ingredients.find({
        where: { familyId },
        select: { name: true },
      });
      existingNames = new Set(
        rows.map((row) => row.name.trim().toLowerCase()),
      );
    }
    return {
      items: items.map((item) => ({
        name: item.name,
        category: item.category,
        exists: existingNames.has(item.name.toLowerCase()),
      })),
    };
  }

  async batchCreateIngredients(
    familyId: string,
    items: AdminBatchAddIngredientItemDto[],
  ): Promise<AdminBatchCreateIngredientsResultDto> {
    const family = await this.families.findOne({ where: { id: familyId } });
    if (!family) throw new NotFoundException('家庭不存在');

    const created: AdminIngredientDto[] = [];
    const skipped: string[] = [];
    for (const item of items) {
      try {
        created.push(
          await this.createIngredient({
            familyId,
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

  async createIngredient(
    dto: AdminCreateIngredientDto,
  ): Promise<AdminIngredientDto> {
    const family = await this.families.findOne({ where: { id: dto.familyId } });
    if (!family) throw new NotFoundException('家庭不存在');

    const duplicate = await this.ingredients.findOne({
      where: { familyId: dto.familyId, name: dto.name },
    });
    if (duplicate) throw new ConflictException('这个家庭里已经有同名食材了');

    const ingredient = this.ingredients.create({
      familyId: dto.familyId,
      name: dto.name,
      category: dto.category ?? null,
      defaultUnit: dto.defaultUnit ?? null,
      note: dto.note ?? null,
      createdById: family.ownerId,
    });
    try {
      await this.ingredients.save(ingredient);
    } catch (error) {
      if (isDuplicateEntry(error)) {
        throw new ConflictException('这个家庭里已经有同名食材了');
      }
      throw error;
    }
    return this.getIngredient(ingredient.id);
  }

  async updateIngredient(
    ingredientId: string,
    dto: AdminUpdateIngredientDto,
  ): Promise<AdminIngredientDto> {
    const ingredient = await this.ingredients.findOne({
      where: { id: ingredientId },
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
        throw new ConflictException('这个家庭里已经有同名食材了');
      }
      throw error;
    }
    return this.getIngredient(ingredient.id);
  }

  async removeIngredient(ingredientId: string): Promise<void> {
    const ingredient = await this.ingredients.findOne({
      where: { id: ingredientId },
    });
    if (!ingredient) throw new NotFoundException('食材不存在');
    await this.ingredients.manager.transaction(async (manager) => {
      await manager.delete(DishIngredient, { ingredientId });
      await manager.delete(Ingredient, { id: ingredientId });
    });
  }

  private async getIngredient(ingredientId: string): Promise<AdminIngredientDto> {
    const ingredient = await this.ingredients.findOne({
      where: { id: ingredientId },
      relations: { family: true },
    });
    if (!ingredient) throw new NotFoundException('食材不存在');
    const usage = await this.links.count({ where: { ingredientId } });
    return this.toIngredientDto(ingredient, usage);
  }

  private toIngredientDto(
    ingredient: Ingredient,
    usageCount: number,
  ): AdminIngredientDto {
    return {
      id: ingredient.id,
      familyId: ingredient.familyId,
      familyName: ingredient.family.name,
      name: ingredient.name,
      category: ingredient.category,
      defaultUnit: ingredient.defaultUnit,
      note: ingredient.note,
      usageCount,
      createdAt: ingredient.createdAt.toISOString(),
    };
  }
}
