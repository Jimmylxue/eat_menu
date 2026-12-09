export const SESSION_COOKIE = 'eatmenu_session';

export const ADMIN_COOKIE = 'eatmenu_admin';

export const ADMIN_SESSION_MAX_AGE = 12 * 60 * 60 * 1000;

export const MULTER_IMAGE_LIMIT = 5 * 1024 * 1024;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);
