import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import type { Repository } from 'typeorm';
import { AVATAR_COLORS, type MeDto } from '@eatmenu/shared';
import { FamilyMember, User } from '../../entities/index.js';
import { isDuplicateEntry } from '../../common/db-errors.js';
import { toUserDto } from '../../common/serializers.js';
import type {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  UpdateProfileDto,
} from './auth.dto.js';

interface AuthPayload {
  me: MeDto;
  token: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(FamilyMember)
    private readonly members: Repository<FamilyMember>,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthPayload> {
    const existing = await this.users.findOne({
      where: { username: dto.username },
    });
    if (existing) {
      throw new ConflictException('这个用户名已经被使用了');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.users.create({
      username: dto.username,
      passwordHash,
      nickname: dto.nickname,
      avatarColor: dto.avatarColor ?? pickAvatarColor(dto.username),
      sessionVersion: 0,
    });

    try {
      await this.users.save(user);
    } catch (error) {
      if (isDuplicateEntry(error)) {
        throw new ConflictException('这个用户名已经被使用了');
      }
      throw error;
    }

    return this.buildAuthPayload(user);
  }

  async login(dto: LoginDto): Promise<AuthPayload> {
    const user = await this.users.findOne({
      where: { username: dto.username },
    });
    const valid = user
      ? await bcrypt.compare(dto.password, user.passwordHash)
      : false;

    if (!user || !valid) {
      throw new UnauthorizedException('用户名或密码错误');
    }

    return this.buildAuthPayload(user);
  }

  async getMe(userId: string): Promise<MeDto> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('账号不存在');

    const membership = await this.members.findOne({
      where: { userId },
      relations: { family: true },
    });

    return {
      user: toUserDto(user),
      family: membership
        ? {
            familyId: membership.familyId,
            familyName: membership.family.name,
            role: membership.role,
          }
        : null,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('账号不存在');

    if (dto.nickname !== undefined) user.nickname = dto.nickname;
    if (dto.avatarColor !== undefined) user.avatarColor = dto.avatarColor;

    await this.users.save(user);
    return toUserDto(user);
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<string> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('账号不存在');

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) throw new BadRequestException('当前密码不正确');

    user.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    user.sessionVersion += 1;
    await this.users.save(user);

    return this.signToken(user);
  }

  private signToken(user: User): Promise<string> {
    return this.jwtService.signAsync({
      sub: user.id,
      sv: user.sessionVersion,
    });
  }

  private async buildAuthPayload(user: User): Promise<AuthPayload> {
    const token = await this.signToken(user);
    return {
      me: await this.getMe(user.id),
      token,
    };
  }
}

function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (const char of seed) {
    hash = (hash * 31 + char.charCodeAt(0)) % 997;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
