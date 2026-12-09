import { BadGatewayException } from '@nestjs/common';
import {
  INGREDIENT_CATEGORIES,
  type IngredientCategory,
} from '@eatmenu/shared';
import {
  extractVisionJson,
  zhipuVisionRequest,
} from './zhipu-vision.js';

const RECOGNIZE_PROMPT =
  '你是家庭食材识别助手。请识别图片里所有可用于做饭的食材（蔬菜、肉类、蛋、水产、豆制品、主食、调料等），忽略厨具和餐具。' +
  '只输出一个 JSON 数组，不要 markdown，不要额外文字：\n' +
  '[{"name":"番茄","category":"VEGETABLE"}]\n' +
  '要求：name 用常见的中文食材名（最多 60 字）；category 只能是 VEGETABLE、MEAT、SEAFOOD、EGG_DAIRY、SOY、STAPLE、CONDIMENT、OTHER 之一；同名去重；最多 15 项；看不清就不要猜。';

export interface RecognizedIngredient {
  name: string;
  category: IngredientCategory;
}

export async function recognizeIngredientsFromImage(
  file: { buffer: Buffer; mimetype: string } | undefined,
): Promise<RecognizedIngredient[]> {
  const content = await zhipuVisionRequest(file, RECOGNIZE_PROMPT);
  const raw = extractVisionJson(content, /\[[\s\S]*\]/);
  if (!Array.isArray(raw)) {
    throw new BadGatewayException('没能识别出食材，换张清晰的图片试试');
  }

  const seen = new Set<string>();
  const items: RecognizedIngredient[] = [];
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
