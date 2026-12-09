import {
  BadGatewayException,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { env } from '../config/env.js';

const VISION_API_URL =
  'https://open.bigmodel.cn/api/paas/v4/chat/completions';

export async function zhipuVisionRequest(
  file: { buffer: Buffer; mimetype: string } | undefined,
  prompt: string,
): Promise<unknown> {
  if (!file?.buffer?.length) {
    throw new BadRequestException('请上传一张图片');
  }
  const apiKey = env.vision.apiKey;
  if (!apiKey) {
    throw new ServiceUnavailableException(
      '识图服务未配置，请联系管理员设置 ZHIPU_API_KEY',
    );
  }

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
              { type: 'text', text: prompt },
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

export function extractVisionJson(
  content: unknown,
  pattern: RegExp,
): unknown {
  const text =
    typeof content === 'string'
      ? content
      : Array.isArray(content)
        ? content
            .map((part) => (part as { text?: string })?.text ?? '')
            .join('')
        : '';
  const matched = text.match(pattern);
  if (!matched) return null;
  try {
    return JSON.parse(matched[0]);
  } catch {
    return null;
  }
}
