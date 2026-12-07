import {
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { AVATAR_COLORS } from '@eatmenu/shared';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class RegisterDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @Matches(/^[a-zA-Z0-9_]{3,24}$/, {
    message: '用户名需为 3-24 位字母、数字或下划线',
  })
  username: string;

  @IsString()
  @Length(6, 72, { message: '密码需为 6-72 位' })
  password: string;

  @Transform(trim)
  @IsString()
  @Length(1, 20, { message: '昵称需为 1-20 个字符' })
  nickname: string;

  @IsOptional()
  @IsIn(AVATAR_COLORS)
  avatarColor?: string;
}

export class LoginDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  username: string;

  @IsString()
  password: string;
}

export class UpdateProfileDto {
  @Transform(trim)
  @IsOptional()
  @IsString()
  @Length(1, 20, { message: '昵称需为 1-20 个字符' })
  nickname?: string;

  @IsOptional()
  @IsIn(AVATAR_COLORS)
  avatarColor?: string;
}

export class ChangePasswordDto {
  @IsString()
  currentPassword: string;

  @IsString()
  @MinLength(6, { message: '新密码至少 6 位' })
  @MaxLength(72, { message: '新密码最多 72 位' })
  newPassword: string;
}
