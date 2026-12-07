import 'reflect-metadata';
import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { AppDataSource } from '../data-source.js';
import { User } from '../entities/index.js';

const PASSWORD_ALPHABET =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

function generatePassword(length = 12): string {
  let password = '';
  for (let index = 0; index < length; index += 1) {
    password += PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)];
  }
  return password;
}

async function main(): Promise<void> {
  const username = process.argv[2]?.trim().toLowerCase();
  if (!username) {
    console.error(
      '用法：npm run user:reset-password -w @eatmenu/api -- <用户名>',
    );
    process.exitCode = 1;
    return;
  }

  await AppDataSource.initialize();
  try {
    const users = AppDataSource.getRepository(User);
    const user = await users.findOne({ where: { username } });
    if (!user) {
      console.error(`找不到用户：${username}`);
      process.exitCode = 1;
      return;
    }

    const newPassword = generatePassword();
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.sessionVersion += 1;
    await users.save(user);

    console.log(`已重置 ${user.nickname}（@${user.username}）的密码`);
    console.log(`新密码：${newPassword}`);
    console.log('所有已登录设备会失效，请用新密码重新登录。');
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch(async (error: unknown) => {
  console.error('重置密码失败', error);
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy().catch(() => undefined);
  }
  process.exitCode = 1;
});
