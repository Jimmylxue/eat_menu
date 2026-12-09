import { BadGatewayException } from '@nestjs/common';
import {
  DISH_CATEGORIES,
  type DishCategory,
} from '@eatmenu/shared';
import {
  extractVisionJson,
  zhipuVisionRequest,
} from './zhipu-vision.js';

const DISH_PROMPT =
  '你是家庭菜谱助手。根据图片里这道菜，提取菜谱信息。' +
  '只输出一个 JSON 对象，不要 markdown，不要额外文字：\n' +
  '{"name":"番茄炒蛋","category":"VEGETABLE","description":"番茄炒出汁、鸡蛋嫩滑的家常快手菜。","tags":["快手","下饭"]}\n' +
  '要求：name 用常见的中文菜名（最多 30 字）；category 只能是 MEAT、VEGETABLE、SOUP、STAPLE、COLD、DESSERT、OTHER 之一；description 用一句中文描述这道菜的样子或口味（最多 60 字）；tags 是 1-3 个简短中文标签（如 快手、下饭、清淡、硬菜），没有就给空数组；如果图片里不是菜品，name 输出空字符串。';

export interface RecognizedDish {
  name: string;
  category: DishCategory;
  description: string;
  tags: string[];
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

  const rawTags = (raw as { tags?: unknown }).tags;
  const tags: string[] = [];
  if (Array.isArray(rawTags)) {
    const seen = new Set<string>();
    for (const tag of rawTags) {
      if (typeof tag !== 'string') continue;
      const clean = tag.trim().slice(0, 12);
      if (!clean || seen.has(clean)) continue;
      seen.add(clean);
      tags.push(clean);
      if (tags.length >= 3) break;
    }
  }

  return { name, category, description, tags };
}
