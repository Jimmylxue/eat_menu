import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const optionalTrim = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed || null;
};

export class AddShoppingItemDto {
  @IsUUID('4', { message: '食材 ID 格式不正确' })
  ingredientId: string;

  @IsOptional()
  @Transform(optionalTrim)
  @IsString()
  @MaxLength(60)
  buyNote?: string | null;
}

export class UpdateShoppingItemDto {
  @IsIn(['BOUGHT'], { message: '只能标记为已买到' })
  status: 'BOUGHT';
}

export class ShoppingHistoryQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit?: number;
}
