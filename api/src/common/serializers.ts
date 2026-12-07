import type { UserBriefDto, UserDto } from '@eatmenu/shared';
import type { User } from '../entities/index.js';

export function toUserBrief(user: User): UserBriefDto {
  return {
    id: user.id,
    nickname: user.nickname,
    avatarColor: user.avatarColor,
  };
}

export function toUserDto(user: User): UserDto {
  return {
    ...toUserBrief(user),
    username: user.username,
  };
}
