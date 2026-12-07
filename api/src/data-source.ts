import 'reflect-metadata';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { ENTITIES } from './entities/index.js';
import { env } from './config/env.js';
import { MIGRATIONS } from './migrations/index.js';

export function buildDataSourceOptions(): DataSourceOptions {
  return {
    type: 'mysql',
    host: env.db.host,
    port: env.db.port,
    username: env.db.username,
    password: env.db.password,
    database: env.db.database,
    ssl: env.db.ssl ? { rejectUnauthorized: false } : undefined,
    charset: 'utf8mb4',
    entities: ENTITIES,
    migrations: MIGRATIONS,
    migrationsRun: false,
    synchronize: env.db.synchronize,
    logging: env.db.logging,
  };
}

export const AppDataSource = new DataSource(buildDataSourceOptions());
