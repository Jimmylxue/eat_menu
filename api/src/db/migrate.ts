import 'reflect-metadata';
import { AppDataSource } from '../data-source.js';

async function main(): Promise<void> {
  await AppDataSource.initialize();
  const applied = await AppDataSource.runMigrations();
  if (applied.length > 0) {
    console.log(`已执行 ${applied.length} 个数据库迁移`);
    for (const migration of applied) {
      console.log(`  - ${migration.name}`);
    }
  } else {
    console.log('数据库已是最新状态');
  }
  await AppDataSource.destroy();
}

main().catch(async (error: unknown) => {
  console.error('数据库迁移失败', error);
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy().catch(() => undefined);
  }
  process.exitCode = 1;
});
