import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { access, mkdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { env } from '../../config/env.js';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MULTER_IMAGE_LIMIT,
} from '../../common/constants.js';

const UUID_FILE_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class UploadsService {
  async saveDishImage(
    file: Express.Multer.File,
    familyId: string,
  ): Promise<string> {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException('只支持 JPG、PNG、WebP 或 HEIC 图片');
    }
    if (file.size > MULTER_IMAGE_LIMIT) {
      throw new BadRequestException('图片不能超过 5MB');
    }

    const directory = path.join(env.uploadDir, familyId);
    await mkdir(directory, { recursive: true });

    const filename = `${randomUUID()}.webp`;
    const absolutePath = path.join(directory, filename);

    try {
      await sharp(file.buffer)
        .rotate()
        .resize({
          width: 1200,
          height: 1200,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 82 })
        .toFile(absolutePath);
    } catch {
      await unlink(absolutePath).catch(() => undefined);
      throw new BadRequestException(
        '这张图片暂时无法处理，请换一张 JPG、PNG 或 WebP 图片',
      );
    }

    return `${familyId}/${filename}`;
  }

  async removeImage(imagePath: string | null): Promise<void> {
    if (!imagePath) return;
    const absolutePath = this.resolveRelativePath(imagePath);
    if (!absolutePath) return;
    await unlink(absolutePath).catch(() => undefined);
  }

  async getImageFile(
    familyId: string,
    filename: string,
  ): Promise<string> {
    if (!UUID_PATTERN.test(familyId) || !UUID_FILE_PATTERN.test(filename)) {
      throw new NotFoundException('图片不存在');
    }
    const absolutePath = path.join(env.uploadDir, familyId, filename);
    try {
      await access(absolutePath);
    } catch {
      throw new NotFoundException('图片不存在');
    }
    return absolutePath;
  }

  private resolveRelativePath(imagePath: string): string | null {
    const [familyId, filename] = imagePath.split('/');
    if (!familyId || !filename) return null;
    if (!UUID_PATTERN.test(familyId) || !UUID_FILE_PATTERN.test(filename)) {
      return null;
    }
    return path.join(env.uploadDir, familyId, filename);
  }
}
