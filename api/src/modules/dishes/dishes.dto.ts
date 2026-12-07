import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  DISH_CATEGORIES,
  DISH_SORTS,
  type DishCategory,
  type DishSort,
} from '@eatmenu/shared';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const toBoolean = ({ value }: { value: unknown }) =>
  value === true || value === 'true' || value === '1';

function parseStringArray({ value }: { value: unknown }): string[] {
  let parsed: unknown = value;
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text) return [];
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text.split(',');
    }
  }
  if (!Array.isArray(parsed)) return parsed as string[];
  return Array.from(
    new Set(
      parsed
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
}

function parseIngredientRows({ value }: { value: unknown }): unknown {
  let parsed: unknown = value;
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text) return [];
    try {
      parsed = JSON.parse(text);
    } catch {
      return value;
    }
  }
  if (!Array.isArray(parsed)) return parsed;
  return parsed.map((row) =>
    plainToInstance(DishIngredientInputDto, row, {
      enableImplicitConversion: true,
    }),
  );
}

export class DishIngredientInputDto {
  @IsUUID('4', { message: '食材 ID 格式不正确' })
  ingredientId: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: '食材数量需为数字' })
  @Min(0)
  @Max(99999)
  quantity?: number | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(16)
  unit?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  note?: string | null;
}

export class DishFormDto {
  @Transform(trim)
  @IsString()
  @Length(1, 60, { message: '菜名需为 1-60 个字符' })
  name: string;

  @IsIn(DISH_CATEGORIES, { message: '请选择正确的菜品分类' })
  category: DishCategory;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000, { message: '备注最多 2000 个字符' })
  description?: string;

  @IsOptional()
  @Transform(parseStringArray)
  @IsArray()
  @ArrayMaxSize(8, { message: '最多 8 个标签' })
  @IsString({ each: true })
  @MaxLength(12, { each: true, message: '单个标签最多 12 个字' })
  tags?: string[];

  @IsOptional()
  @Transform(parseIngredientRows)
  @IsArray()
  @ArrayMaxSize(30, { message: '一道菜最多关联 30 种食材' })
  @ValidateNested({ each: true })
  ingredients?: DishIngredientInputDto[];

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  removeImage?: boolean;
}

export class DishListQueryDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;

  @IsOptional()
  @IsIn(DISH_CATEGORIES)
  category?: DishCategory;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(12)
  tag?: string;

  @IsOptional()
  @IsIn(DISH_SORTS)
  sort?: DishSort;
}

export class RandomDishesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(3)
  count?: number;

  @IsOptional()
  @Transform(({ value }) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string' && value.trim()) {
      return value.split(',').map((item) => item.trim());
    }
    return undefined;
  })
  @IsArray()
  @IsIn(DISH_CATEGORIES, { each: true })
  categories?: DishCategory[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(90)
  excludeRecentDays?: number;
}

export class CookDishDto {
  @IsOptional()
  @IsString()
  @Length(10, 10)
  cookedOn?: string;
}
