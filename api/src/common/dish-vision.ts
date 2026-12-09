import { BadGatewayException } from '@nestjs/common';
import {
  DISH_CATEGORIES,
  INGREDIENT_CATEGORIES,
  type DishCategory,
  type IngredientCategory,
} from '@eatmenu/shared';
import {
  extractVisionJson,
  zhipuVisionRequest,
} from './zhipu-vision.js';

const DISH_PROMPT =
  '你是家庭菜谱助手。根据图片里这道菜，提取菜谱信息。' +
  '只输出一个 JSON 对象，不要 markdown，不要额外文字：\n' +
  '{"name":"番茄炒蛋","category":"VEGETABLE","description":"番茄炒出汁、鸡蛋嫩滑的家常快手菜。","tags":["快手","下饭"],"ingredients":[{"name":"番茄","quantity":2,"unit":"个","category":"VEGETABLE"},{"name":"鸡蛋","quantity":3,"unit":"个","category":"EGG_DAIRY"}]}\n' +
  '要求：name 用常见的中文菜名（最多 30 字）；category 只能是 MEAT、VEGETABLE、SOUP、STAPLE、COLD、DESSERT、OTHER 之一；description 用一句中文描述这道菜的样子或口味（最多 60 字）；tags 是 1-3 个简短中文标签（如 快手、下饭、清淡、硬菜），没有就给空数组；' +
  'ingredients 列出这道菜需要的 2-8 种主要食材，每项：name 用常见中文食材名（最多 20 字）；quantity 是数字（拿不准就给 null）；unit 是单位（个、克、勺等，拿不准就给 null）；category 只能是 VEGETABLE、MEAT、SEAFOOD、EGG_DAIRY、SOY、STAPLE、CONDIMENT、OTHER 之一；如果图片里不是菜品，name 输出空字符串且 ingredients 为空数组。';

export interface RecognizedDishIngredient {
  name: string;
  quantity: number | null;
  unit: string | null;
  category: IngredientCategory;
}

export interface RecognizedDish {
  name: string;
  category: DishCategory;
  description: string;
  tags: string[];
  ingredients: RecognizedDishIngredient[];
}

export async function recognizeDishFromImage(
  file: { buffer: Buffer; mimetype: string } | undefined,
): Promise<RecognizedDish> {
  const content = await zhipuVisionRequest(file, DISH_PROMPT);
  const raw = extractVisionJson(content, /\{[\s\S]*\}/);
  if (!raw || typeof raw !== 'object') {
    throw new BadGatewayException('没能认出这道菜，换张清晰的图片试试');
  }

  const name =
    typeof (raw as { name?: unknown }).name === 'string'
      ? (raw as { name: string }).name.trim().slice(0, 30)
      : '';
  if (!name) {
    throw new BadGatewayException('没能认出这道菜，换张清晰的图片试试');
  }

  const rawCategory = (raw as { category?: unknown }).category;
  const category =
    typeof rawCategory === 'string' &&
    (DISH_CATEGORIES as readonly string[]).includes(rawCategory)
      ? (rawCategory as DishCategory)
      : 'OTHER';

  const description =
    typeof (raw as { description?: unknown }).description === 'string'
      ? (raw as { description: string }).description.trim().slice(0, 200)
      : '';

  const tags = parseTags((raw as { tags?: unknown }).tags);
  const ingredients = parseIngredients(
    (raw as { ingredients?: unknown }).ingredients,
  );

  return { name, category, description, tags, ingredients };
}

function parseTags(rawTags: unknown): string[] {
  const tags: string[] = [];
  if (!Array.isArray(rawTags)) return tags;
  const seen = new Set<string>();
  for (const tag of rawTags) {
    if (typeof tag !== 'string') continue;
    const clean = tag.trim().slice(0, 12);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    tags.push(clean);
    if (tags.length >= 3) break;
  }
  return tags;
}

function parseIngredients(raw: unknown): RecognizedDishIngredient[] {
  const items: RecognizedDishIngredient[] = [];
  if (!Array.isArray(raw)) return items;
  const seen = new Set<string>();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as {
      name?: unknown;
      quantity?: unknown;
      unit?: unknown;
      category?: unknown;
    };
    const name =
      typeof item.name === 'string' ? item.name.trim().slice(0, 20) : '';
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const quantity =
      typeof item.quantity === 'number' &&
      Number.isFinite(item.quantity) &&
      item.quantity >= 0 &&
      item.quantity <= 99999
        ? item.quantity
        : null;
    const unit =
      typeof item.unit === 'string' && item.unit.trim()
        ? item.unit.trim().slice(0, 16)
        : null;
    const category =
      typeof item.category === 'string' &&
      (INGREDIENT_CATEGORIES as readonly string[]).includes(item.category)
        ? (item.category as IngredientCategory)
        : 'OTHER';

    items.push({ name, quantity, unit, category });
    if (items.length >= 10) break;
  }
  return items;
}
