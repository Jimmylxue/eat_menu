import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { DataSource, type Repository } from 'typeorm';
import type { FamilyDto, FamilyMemberDto } from '@eatmenu/shared';
import { env } from '../../config/env.js';
import {
  CookRecord,
  Dish,
  Family,
  FamilyMember,
  Ingredient,
  MealOrder,
  ShoppingOrder,
  User,
  Wish,
} from '../../entities/index.js';

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

@Injectable()
export class FamiliesService {
  constructor(
    @InjectRepository(Family) private readonly families: Repository<Family>,
    @InjectRepository(FamilyMember)
    private readonly members: Repository<FamilyMember>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly dataSource: DataSource,
  ) {}

  async create(userId: string, name: string): Promise<FamilyDto> {
    await this.assertNotInFamily(userId);

    const inviteCode = await this.generateInviteCode();

    const familyId = await this.dataSource.transaction(async (manager) => {
      const family = manager.create(Family, {
        name,
        inviteCode,
        ownerId: userId,
      });
      const saved = await manager.save(family);
      await manager.save(
        manager.create(FamilyMember, {
          familyId: saved.id,
          userId,
          role: 'OWNER',
        }),
      );
      return saved.id;
    });

    return this.getFamilyDto(familyId);
  }

  async join(userId: string, inviteCode: string): Promise<FamilyDto> {
    await this.assertNotInFamily(userId);

    const family = await this.families.findOne({ where: { inviteCode } });
    if (!family) throw new NotFoundException('邀请码不存在，请检查后重试');

    await this.members.save(
      this.members.create({
        familyId: family.id,
        userId,
        role: 'MEMBER',
      }),
    );

    return this.getFamilyDto(family.id);
  }

  async getMine(familyId: string): Promise<FamilyDto> {
    return this.getFamilyDto(familyId);
  }

  async rename(familyId: string, name: string): Promise<FamilyDto> {
    const family = await this.families.findOne({ where: { id: familyId } });
    if (!family) throw new NotFoundException('家庭不存在');
    family.name = name;
    await this.families.save(family);
    return this.getFamilyDto(familyId);
  }

  async regenerateInviteCode(familyId: string): Promise<FamilyDto> {
    const family = await this.families.findOne({ where: { id: familyId } });
    if (!family) throw new NotFoundException('家庭不存在');
    family.inviteCode = await this.generateInviteCode(family.inviteCode);
    await this.families.save(family);
    return this.getFamilyDto(familyId);
  }

  async resetMemberPassword(
    familyId: string,
    membershipId: string,
    newPassword: string,
  ): Promise<void> {
    const membership = await this.members.findOne({
      where: { id: membershipId, familyId },
      relations: { user: true },
    });
    if (!membership) throw new NotFoundException('成员不存在');
    if (membership.role === 'OWNER') {
      throw new BadRequestException('请通过个人设置修改自己的密码');
    }

    membership.user.passwordHash = await bcrypt.hash(newPassword, 10);
    membership.user.sessionVersion += 1;
    await this.users.save(membership.user);
  }

  async removeMember(familyId: string, membershipId: string): Promise<void> {
    const membership = await this.members.findOne({
      where: { id: membershipId, familyId },
    });
    if (!membership) throw new NotFoundException('成员不存在');
    if (membership.role === 'OWNER') {
      throw new BadRequestException('不能移除家庭创建者');
    }
    await this.members.delete(membership.id);
  }

  async leave(userId: string): Promise<void> {
    const membership = await this.members.findOne({ where: { userId } });
    if (!membership) throw new NotFoundException('你还没有加入家庭');
    if (membership.role === 'OWNER') {
      throw new BadRequestException(
        '创建者不能退出家庭，可以选择解散家庭',
      );
    }
    await this.members.delete(membership.id);
  }

  async dissolve(familyId: string): Promise<void> {
    const family = await this.families.findOne({ where: { id: familyId } });
    if (!family) throw new NotFoundException('家庭不存在');
    await this.dataSource.transaction(async (manager) => {
      // 显式按依赖顺序删除，避免 order_items.dishId 的 RESTRICT 冲突
      await manager.delete(MealOrder, { familyId });
      await manager.delete(ShoppingOrder, { familyId });
      await manager.delete(CookRecord, { familyId });
      await manager.delete(Wish, { familyId });
      await manager.delete(Dish, { familyId });
      await manager.delete(Ingredient, { familyId });
      await manager.delete(Family, familyId);
    });
    await rm(path.join(env.uploadDir, familyId), {
      recursive: true,
      force: true,
    }).catch(() => undefined);
  }

  private async getFamilyDto(familyId: string): Promise<FamilyDto> {
    const family = await this.families.findOne({ where: { id: familyId } });
    if (!family) throw new NotFoundException('家庭不存在');

    const members = await this.members.find({
      where: { familyId },
      relations: { user: true },
      order: { joinedAt: 'ASC' },
    });

    const memberDtos: FamilyMemberDto[] = members.map((membership) => ({
      membershipId: membership.id,
      id: membership.user.id,
      username: membership.user.username,
      nickname: membership.user.nickname,
      avatarColor: membership.user.avatarColor,
      role: membership.role,
      joinedAt: membership.joinedAt.toISOString(),
    }));

    return {
      id: family.id,
      name: family.name,
      inviteCode: family.inviteCode,
      ownerId: family.ownerId,
      createdAt: family.createdAt.toISOString(),
      members: memberDtos,
    };
  }

  private async assertNotInFamily(userId: string): Promise<void> {
    const membership = await this.members.findOne({ where: { userId } });
    if (membership) {
      throw new ConflictException('你已经加入了一个家庭');
    }
  }

  private async generateInviteCode(previous?: string): Promise<string> {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      let code = '';
      for (let index = 0; index < 8; index += 1) {
        code += INVITE_ALPHABET[randomInt(INVITE_ALPHABET.length)];
      }
      if (code === previous) continue;
      const exists = await this.families.findOne({
        where: { inviteCode: code },
        select: { id: true },
      });
      if (!exists) return code;
    }
    throw new ConflictException('邀请码生成失败，请稍后再试');
  }
}
