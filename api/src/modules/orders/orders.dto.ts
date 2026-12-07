import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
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
  MEAL_TYPES,
  ORDER_STATUSES,
  type MealType,
  type OrderStatus,
} from '@eatmenu/shared';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const optionalTrim = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed || null;
};

export class CreateOrderItemDto {
  @IsUUID('4', { message: '菜品 ID 格式不正确' })
  dishId: string;

  @IsOptional()
  @Transform(optionalTrim)
  @IsString()
  @MaxLength(120)
  note?: string | null;
}

export class CreateOrderDto {
  @IsString()
  @Length(10, 10, { message: '用餐日期格式不正确' })
  mealDate: string;

  @IsIn(MEAL_TYPES, { message: '请选择午餐或晚餐' })
  mealType: MealType;

  @IsOptional()
  @Transform(optionalTrim)
  @IsString()
  @MaxLength(200)
  note?: string | null;

  @IsArray()
  @ArrayMinSize(1, { message: '至少选择一道菜' })
  @ArrayMaxSize(10, { message: '一次最多点 10 道菜' })
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];
}

export class OrderListQueryDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  from?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  to?: string;

  @IsOptional()
  @IsIn(ORDER_STATUSES)
  status?: OrderStatus;

  @IsOptional()
  @IsIn(['upcoming', 'history'])
  scope?: 'upcoming' | 'history';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class UpdateOrderStatusDto {
  @IsIn(['COOKED', 'CANCELLED'], {
    message: '只能标记为上桌或取消',
  })
  status: 'COOKED' | 'CANCELLED';
}
