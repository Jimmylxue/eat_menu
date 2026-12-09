import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: ['.env', '../.env'], quiet: true });

const nodeEnv = process.env.NODE_ENV ?? 'development';

function numberFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new Error(`环境变量 ${name} 必须是数字`);
  }
  return value;
}

function sessionSecret(): string {
  const value =
    process.env.SESSION_SECRET ?? 'eatmenu-dev-secret-change-me';
  const weak =
    value.length < 32 ||
    value.includes('change-me') ||
    value.includes('please-change');
  if (nodeEnv === 'production' && weak) {
    throw new Error(
      '生产环境的 SESSION_SECRET 必须是至少 32 位的随机字符串，且不能使用示例值',
    );
  }
  return value;
}

const uploadDir = process.env.UPLOAD_DIR ?? '../data/uploads';
const webDist = process.env.WEB_DIST ?? '../web/dist';

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: numberFromEnv('PORT', 3000),
  sessionSecret: sessionSecret(),
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: numberFromEnv('DB_PORT', 3306),
    username: process.env.DB_USER ?? 'eatmenu',
    password: process.env.DB_PASSWORD ?? 'eatmenu_dev',
    database: process.env.DB_NAME ?? 'eatmenu',
    logging: process.env.DB_LOGGING === 'true',
    ssl: process.env.DB_SSL === 'true',
    synchronize: process.env.DB_SYNCHRONIZE === 'true',
  },
  uploadDir: path.resolve(process.cwd(), uploadDir),
  webDist: path.resolve(process.cwd(), webDist),
  sessionDays: 30,
  sessionRenewAfterHours: numberFromEnv('SESSION_RENEW_AFTER_HOURS', 24),
  admin: {
    username: process.env.ADMIN_USERNAME ?? '',
    password: process.env.ADMIN_PASSWORD ?? '',
  },
  certDomains: (process.env.CERTS_PROBE_DOMAINS ?? '')
    .split(',')
    .map((domain) => domain.trim())
    .filter(Boolean),
  vision: {
    apiKey: process.env.ZHIPU_API_KEY ?? '',
    model: process.env.ZHIPU_VISION_MODEL ?? 'glm-4v-flash',
  },
} as const;
