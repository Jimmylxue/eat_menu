import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import { WISH_STATUSES, type WishStatus } from '@eatmenu/shared';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const optionalTrim = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed || null;
};

export class CreateWishDto {
  @Transform(trim)
  @IsString()
  @Length(1, 60, { message: '想吃的菜名需为 1-60 个字符' })
  title: string;

  @IsOptional()
  @Transform(optionalTrim)
  @IsString()
  @MaxLength(200)
  note?: string | null;
}

export class UpdateWishStatusDto {
  @IsIn(WISH_STATUSES, { message: '状态不正确' })
  status: WishStatus;
}

export class WishListQueryDto {
  @IsOptional()
  @IsIn(WISH_STATUSES)
  status?: WishStatus;
}
