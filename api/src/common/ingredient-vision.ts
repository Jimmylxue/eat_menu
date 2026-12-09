import {
  BadGatewayException,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  INGREDIENT_CATEGORIES,
  type IngredientCategory,
} from '@eatmenu/shared';
import { env } from '../config/env.js';

const VISION_API_URL =
  'https://open.bigmodel.cn/api/paas/v4/chat/completions';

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
  if (!file?.buffer?.length) {
    throw new BadRequestException('请上传一张食材图片');
  }
  const apiKey = env.vision.apiKey;
  if (!apiKey) {
    throw new ServiceUnavailableException(
      '识图服务未配置，请联系管理员设置 ZHIPU_API_KEY',
    );
  }
  const content = await callVisionApi(apiKey, file);
  return parseRecognizedItems(content);
}

async function callVisionApi(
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

function parseRecognizedItems(content: unknown): RecognizedIngredient[] {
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
