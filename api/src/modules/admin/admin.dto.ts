import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import {
  INGREDIENT_CATEGORIES,
  type IngredientCategory,
} from '@eatmenu/shared';
import { DishFormDto } from '../dishes/dishes.dto.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const optionalTrim = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed || null;
};

export class AdminLoginDto {
  @Transform(trim)
  @IsString()
  @Length(1, 60)
  username: string;

  @IsString()
  @Length(1, 120)
  password: string;
}

export class AdminSearchQueryDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;
}

export class AdminIngredientQueryDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;

  @IsOptional()
  @IsIn(INGREDIENT_CATEGORIES)
  category?: IngredientCategory;

  @IsOptional()
  @IsUUID('4', { message: '家庭 ID 格式不正确' })
  familyId?: string;

  @IsOptional()
  @IsIn(['used', 'unused'])
  usage?: 'used' | 'unused';
}

export class AdminCreateIngredientDto {
  @IsUUID('4', { message: '家庭 ID 格式不正确' })
  familyId: string;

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

export class AdminUpdateIngredientDto {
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

export class AdminRecognizeDto {
  @IsOptional()
  @Transform(trim)
  @IsUUID('4', { message: '家庭 ID 格式不正确' })
  familyId?: string;
}

export class AdminBatchAddIngredientItemDto {
  @Transform(trim)
  @IsString()
  @Length(1, 60, { message: '食材名称需为 1-60 个字符' })
  name: string;

  @IsOptional()
  @IsIn(INGREDIENT_CATEGORIES)
  category?: IngredientCategory | null;
}

export class AdminBatchAddIngredientsDto {
  @IsUUID('4', { message: '家庭 ID 格式不正确' })
  familyId: string;

  @IsArray()
  @ArrayMinSize(1, { message: '至少选择一个食材' })
  @ArrayMaxSize(20, { message: '一次最多添加 20 种食材' })
  @ValidateNested({ each: true })
  @Type(() => AdminBatchAddIngredientItemDto)
  items: AdminBatchAddIngredientItemDto[];
}

export class AdminCreateDishDto extends DishFormDto {
  @IsUUID('4', { message: '家庭 ID 格式不正确' })
  familyId: string;
}
