import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import {
  INGREDIENT_CATEGORIES,
  type IngredientCategory,
} from '@eatmenu/shared';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const optionalTrim = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed || null;
};

export class CreateIngredientDto {
  @Transform(trim)
  @IsString()
  @Length(1, 60, { message: '食材名称需为 1-60 个字符' })
  name: string;

  @IsOptional()
  @IsIn(INGREDIENT_CATEGORIES)
  category?: IngredientCategory | null;

  @IsOptional()
  @Transform(optionalTrim)
  @IsString()
  @MaxLength(16)
  defaultUnit?: string | null;

  @IsOptional()
  @Transform(optionalTrim)
  @IsString()
  @MaxLength(200)
  note?: string | null;
}

export class UpdateIngredientDto extends CreateIngredientDto {}

export class IngredientListQueryDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;

  @IsOptional()
  @IsIn(INGREDIENT_CATEGORIES)
  category?: IngredientCategory;
}
