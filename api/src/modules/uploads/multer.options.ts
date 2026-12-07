import { BadRequestException } from '@nestjs/common';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface.js';
import { memoryStorage } from 'multer';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MULTER_IMAGE_LIMIT,
} from '../../common/constants.js';

export const imageMulterOptions: MulterOptions = {
  storage: memoryStorage(),
  limits: { fileSize: MULTER_IMAGE_LIMIT, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      callback(
        new BadRequestException('只支持 JPG、PNG、WebP 或 HEIC 图片'),
        false,
      );
      return;
    }
    callback(null, true);
  },
};
