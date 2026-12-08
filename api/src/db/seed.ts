import 'reflect-metadata';
import bcrypt from 'bcryptjs';
import type { DishCategory, IngredientCategory } from '@eatmenu/shared';
import { AppDataSource } from '../data-source.js';
import { addDays, dateInAppTimeZone } from '../common/dates.js';
import {
  CookRecord,
  Dish,
  DishIngredient,
  Family,
  FamilyMember,
  Ingredient,
  MealOrder,
  OrderItem,
  ShoppingItem,
  ShoppingOrder,
  User,
  Wish,
} from '../entities/index.js';

interface IngredientSeed {
  key: string;
  name: string;
  category: IngredientCategory;
  unit: string;
  buyNote?: string;
}

interface DishSeed {
  name: string;
  category: DishCategory;
  description: string;
  tags: string[];
  createdBy: 'a' | 'b';
  items: Array<{
    key: string;
    quantity: number | null;
    unit?: string | null;
    note?: string | null;
  }>;
  cookedDaysAgo: number[];
}

const INGREDIENTS: IngredientSeed[] = [
  { key: 'tomato', name: '番茄', category: 'VEGETABLE', unit: '个' },
  { key: 'egg', name: '鸡蛋', category: 'EGG_DAIRY', unit: '个', buyNote: '买一板' },
  { key: 'pork', name: '五花肉', category: 'MEAT', unit: '克' },
  { key: 'rockSugar', name: '冰糖', category: 'CONDIMENT', unit: '克' },
  { key: 'soy', name: '生抽', category: 'CONDIMENT', unit: '勺' },
  { key: 'greens', name: '青菜', category: 'VEGETABLE', unit: '克' },
  { key: 'garlic', name: '蒜', category: 'VEGETABLE', unit: '瓣' },
  { key: 'seaweed', name: '紫菜', category: 'OTHER', unit: '把' },
  { key: 'shrimp', name: '虾皮', category: 'SEAFOOD', unit: '克' },
  { key: 'ribs', name: '排骨', category: 'MEAT', unit: '克' },
  { key: 'vinegar', name: '香醋', category: 'CONDIMENT', unit: '勺' },
  { key: 'sugar', name: '白糖', category: 'CONDIMENT', unit: '克' },
  { key: 'tofu', name: '豆腐', category: 'SOY', unit: '块' },
  { key: 'mince', name: '肉末', category: 'MEAT', unit: '克' },
  { key: 'cucumber', name: '黄瓜', category: 'VEGETABLE', unit: '根' },
  { key: 'snowFungus', name: '银耳', category: 'OTHER', unit: '朵' },
  { key: 'lotusSeed', name: '莲子', category: 'OTHER', unit: '克' },
  { key: 'cola', name: '可乐', category: 'OTHER', unit: '罐', buyNote: '再买两罐' },
  { key: 'wings', name: '鸡翅', category: 'MEAT', unit: '个' },
];

const DISHES: DishSeed[] = [
  {
    name: '番茄炒蛋',
    category: 'VEGETABLE',
    description: '家里最常做的快手菜。番茄要炒出汁，鸡蛋嫩一点。',
    tags: ['快手', '下饭'],
    createdBy: 'a',
    items: [
      { key: 'tomato', quantity: 2, unit: '个', note: '选熟一点的' },
      { key: 'egg', quantity: 3, unit: '个' },
    ],
    cookedDaysAgo: [1, 3, 7, 12, 20, 30],
  },
  {
    name: '红烧肉',
    category: 'MEAT',
    description: '小火慢炖，收汁亮亮的。阿明最拿手的一道。',
    tags: ['硬菜', '下饭'],
    createdBy: 'a',
    items: [
      { key: 'pork', quantity: 500, unit: '克', note: '切块' },
      { key: 'rockSugar', quantity: 20, unit: '克' },
      { key: 'soy', quantity: 2, unit: '勺' },
    ],
    cookedDaysAgo: [10, 24, 40],
  },
  {
    name: '清炒时蔬',
    category: 'VEGETABLE',
    description: '青菜大火快炒，出锅前放蒜末。',
    tags: ['清淡', '快手'],
    createdBy: 'b',
    items: [
      { key: 'greens', quantity: 300, unit: '克' },
      { key: 'garlic', quantity: 3, unit: '瓣', note: '切末' },
    ],
    cookedDaysAgo: [2, 9],
  },
  {
    name: '紫菜蛋花汤',
    category: 'SOUP',
    description: '五分钟就能上桌的汤，蛋花要细。',
    tags: ['汤水', '清淡'],
    createdBy: 'b',
    items: [
      { key: 'seaweed', quantity: 1, unit: '把' },
      { key: 'egg', quantity: 2, unit: '个' },
      { key: 'shrimp', quantity: 10, unit: '克' },
    ],
    cookedDaysAgo: [5],
  },
  {
    name: '糖醋排骨',
    category: 'MEAT',
    description: '酸甜口，收汁到能挂在排骨上。',
    tags: ['酸甜', '硬菜'],
    createdBy: 'a',
    items: [
      { key: 'ribs', quantity: 500, unit: '克' },
      { key: 'vinegar', quantity: 3, unit: '勺' },
      { key: 'sugar', quantity: 40, unit: '克' },
    ],
    cookedDaysAgo: [45],
  },
  {
    name: '麻婆豆腐',
    category: 'MEAT',
    description: '豆腐要嫩，花椒最后撒。',
    tags: ['辣', '下饭'],
    createdBy: 'b',
    items: [
      { key: 'tofu', quantity: 1, unit: '块' },
      { key: 'mince', quantity: 100, unit: '克' },
    ],
    cookedDaysAgo: [21],
  },
  {
    name: '凉拌黄瓜',
    category: 'COLD',
    description: '拍黄瓜，蒜和醋多一点，夏天最舒服。',
    tags: ['清爽', '快手'],
    createdBy: 'b',
    items: [
      { key: 'cucumber', quantity: 2, unit: '根' },
      { key: 'garlic', quantity: 2, unit: '瓣' },
      { key: 'vinegar', quantity: 2, unit: '勺' },
    ],
    cookedDaysAgo: [60, 75],
  },
  {
    name: '银耳莲子羹',
    category: 'DESSERT',
    description: '周末慢慢炖一锅，放凉了更好喝。',
    tags: ['甜品', '滋润'],
    createdBy: 'a',
    items: [
      { key: 'snowFungus', quantity: 2, unit: '朵' },
      { key: 'lotusSeed', quantity: 30, unit: '克' },
      { key: 'rockSugar', quantity: 20, unit: '克' },
    ],
    cookedDaysAgo: [],
  },
  {
    name: '可乐鸡翅',
    category: 'MEAT',
    description: '甜甜的，收汁后颜色很好看。',
    tags: ['甜', '下饭'],
    createdBy: 'b',
    items: [
      { key: 'cola', quantity: 1, unit: '罐' },
      { key: 'wings', quantity: 8, unit: '个' },
    ],
    cookedDaysAgo: [],
  },
];

async function main(): Promise<void> {
  await AppDataSource.initialize();
  try {
    const users = AppDataSource.getRepository(User);
    if ((await users.count()) > 0) {
      console.log('数据库里已经有数据，跳过演示数据初始化。');
      return;
    }

    const today = dateInAppTimeZone();
    const passwordHash = await bcrypt.hash('family123', 10);

    await AppDataSource.transaction(async (manager) => {
      const userA = await manager.save(
        manager.create(User, {
          username: 'demo_a',
          nickname: '阿明',
          avatarColor: '#C9553F',
          passwordHash,
          sessionVersion: 0,
        }),
      );
      const userB = await manager.save(
        manager.create(User, {
          username: 'demo_b',
          nickname: '阿芳',
          avatarColor: '#6B8E6E',
          passwordHash,
          sessionVersion: 0,
        }),
      );

      const family = await manager.save(
        manager.create(Family, {
          name: '我们家的餐桌',
          inviteCode: 'DEMO2026',
          ownerId: userA.id,
        }),
      );
      await manager.save([
        manager.create(FamilyMember, {
          familyId: family.id,
          userId: userA.id,
          role: 'OWNER',
        }),
        manager.create(FamilyMember, {
          familyId: family.id,
          userId: userB.id,
          role: 'MEMBER',
        }),
      ]);

      const ingredientMap = new Map<string, Ingredient>();
      for (const seed of INGREDIENTS) {
        const ingredient = await manager.save(
          manager.create(Ingredient, {
            familyId: family.id,
            name: seed.name,
            category: seed.category,
            defaultUnit: seed.unit,
            note: null,
            createdById: userA.id,
          }),
        );
        ingredientMap.set(seed.key, ingredient);
      }

      const dishMap = new Map<string, Dish>();
      for (const seed of DISHES) {
        const creator = seed.createdBy === 'a' ? userA : userB;
        const dish = await manager.save(
          manager.create(Dish, {
            familyId: family.id,
            name: seed.name,
            category: seed.category,
            tags: seed.tags,
            description: seed.description,
            imagePath: null,
            archived: false,
            createdById: creator.id,
            updatedById: creator.id,
          }),
        );
        dishMap.set(seed.name, dish);

        await manager.insert(
          DishIngredient,
          seed.items.map((item, index) => {
            const ingredient = ingredientMap.get(item.key);
            if (!ingredient) {
              throw new Error(`缺少演示食材：${item.key}`);
            }
            return {
              dishId: dish.id,
              ingredientId: ingredient.id,
              quantity: item.quantity,
              unit: item.unit ?? ingredient.defaultUnit,
              note: item.note ?? null,
              sort: index,
            };
          }),
        );

        if (seed.cookedDaysAgo.length > 0) {
          await manager.insert(
            CookRecord,
            seed.cookedDaysAgo.map((days) => ({
              familyId: family.id,
              dishId: dish.id,
              cookedOn: addDays(today, -days),
              source: 'MANUAL' as const,
              createdById: creator.id,
            })),
          );
        }
      }

      const tomatoEgg = dishMap.get('番茄炒蛋');
      const soup = dishMap.get('紫菜蛋花汤');
      const pork = dishMap.get('红烧肉');
      const greens = dishMap.get('清炒时蔬');
      const colaChicken = dishMap.get('可乐鸡翅');
      const cucumber = dishMap.get('凉拌黄瓜');

      if (!tomatoEgg || !soup || !pork || !greens || !colaChicken || !cucumber) {
        throw new Error('演示菜品创建失败');
      }

      const dinnerTonight = await manager.save(
        manager.create(MealOrder, {
          familyId: family.id,
          requesterId: userB.id,
          note: '想吃清淡一点',
          status: 'PENDING',
        }),
      );
      await manager.insert(OrderItem, [
        {
          orderId: dinnerTonight.id,
          dishId: tomatoEgg.id,
          note: '多放点番茄',
          status: 'PENDING' as const,
        },
        {
          orderId: dinnerTonight.id,
          dishId: soup.id,
          note: null,
          status: 'PENDING' as const,
        },
      ]);

      const lunchTomorrow = await manager.save(
        manager.create(MealOrder, {
          familyId: family.id,
          requesterId: userA.id,
          note: null,
          status: 'PENDING',
        }),
      );
      await manager.insert(OrderItem, [
        {
          orderId: lunchTomorrow.id,
          dishId: pork.id,
          note: '少放点糖',
          status: 'PENDING' as const,
        },
        {
          orderId: lunchTomorrow.id,
          dishId: greens.id,
          note: null,
          status: 'PENDING' as const,
        },
      ]);

      const dinnerTomorrow = await manager.save(
        manager.create(MealOrder, {
          familyId: family.id,
          requesterId: userB.id,
          note: '想喝点汤',
          status: 'PENDING',
        }),
      );
      await manager.insert(OrderItem, [
        {
          orderId: dinnerTomorrow.id,
          dishId: colaChicken.id,
          note: '甜甜的',
          status: 'PENDING' as const,
        },
        {
          orderId: dinnerTomorrow.id,
          dishId: cucumber.id,
          note: null,
          status: 'PENDING' as const,
        },
      ]);

      await manager.save([
        manager.create(Wish, {
          familyId: family.id,
          title: '炸酱面',
          note: '想吃手擀面那种，配黄瓜丝。',
          status: 'OPEN',
          createdById: userB.id,
          acceptedDishId: null,
        }),
        manager.create(Wish, {
          familyId: family.id,
          title: '酸菜鱼',
          note: '找一天一起学着做。',
          status: 'OPEN',
          createdById: userA.id,
          acceptedDishId: null,
        }),
      ]);

      const shoppingSeeds = INGREDIENTS.filter((seed) => seed.buyNote);
      if (shoppingSeeds.length > 0) {
        const shoppingOrder = await manager.save(
          manager.create(ShoppingOrder, {
            familyId: family.id,
            status: 'OPEN',
            createdById: userB.id,
          }),
        );
        await manager.insert(
          ShoppingItem,
          shoppingSeeds.map((seed) => {
            const ingredient = ingredientMap.get(seed.key);
            if (!ingredient) {
              throw new Error(`缺少演示食材：${seed.key}`);
            }
            return {
              orderId: shoppingOrder.id,
              ingredientId: ingredient.id,
              name: ingredient.name,
              buyNote: seed.buyNote ?? null,
              status: 'PENDING' as const,
              createdById: userB.id,
            };
          }),
        );
      }
    });

    console.log('演示数据已经准备好：');
    console.log('  家庭：我们家的餐桌（邀请码 DEMO2026）');
    console.log('  账号：demo_a / family123（阿明，家庭创建者）');
    console.log('  账号：demo_b / family123（阿芳，家庭成员）');
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch(async (error: unknown) => {
  console.error('演示数据初始化失败', error);
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy().catch(() => undefined);
  }
  process.exitCode = 1;
});
