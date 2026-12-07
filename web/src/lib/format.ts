import {
  DISH_CATEGORY_LABELS,
  INGREDIENT_CATEGORY_LABELS,
  MEAL_TYPE_LABELS,
  type DishCategory,
  type IngredientCategory,
  type MealType,
} from '@eatmenu/shared';

const TIME_ZONE = 'Asia/Shanghai';

export function todayIso(): string {
  return dateInZone(new Date());
}

export function dateInZone(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') values[part.type] = part.value;
  }
  return `${values.year}-${values.month}-${values.day}`;
}

export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function diffDays(later: string, earlier: string): number {
  const parse = (value: string) =>
    Date.UTC(...(value.split('-').map(Number) as [number, number, number]));
  return Math.round((parse(later) - parse(earlier)) / 86_400_000);
}

export function dayGreeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE,
      hour: '2-digit',
      hour12: false,
    }).format(new Date()),
  );
  if (hour < 11) return '早上好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export function dateHeading(isoDate = todayIso()): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][
    date.getUTCDay()
  ];
  return `${month}月${day}日 · ${weekday}`;
}

export function mealDateLabel(isoDate: string, today = todayIso()): string {
  const diff = diffDays(isoDate, today);
  if (diff === 0) return '今天';
  if (diff === 1) return '明天';
  if (diff === 2) return '后天';
  if (diff === -1) return '昨天';
  const [, month, day] = isoDate.split('-').map(Number);
  return `${month}月${day}日`;
}

export function shortDate(isoDate: string): string {
  const [, month, day] = isoDate.split('-').map(Number);
  return `${month}月${day}日`;
}

export function cookedAgoLabel(
  days: number | null,
  lastCookedOn: string | null,
): string {
  if (lastCookedOn === null || days === null) return '还没做过';
  if (days === 0) return '今天刚做过';
  if (days === 1) return '昨天做过';
  return `${days} 天没吃了`;
}

export function lastCookedLabel(
  days: number | null,
  lastCookedOn: string | null,
): string {
  if (lastCookedOn === null || days === null) return '还没做过';
  if (days === 0) return '今天';
  if (days === 1) return '昨天';
  return `${days} 天前`;
}

export function categoryLabel(category: DishCategory): string {
  return DISH_CATEGORY_LABELS[category] ?? '其他';
}

export function ingredientCategoryLabel(
  category: IngredientCategory | null,
): string {
  return category ? INGREDIENT_CATEGORY_LABELS[category] : '其他';
}

export function mealTypeLabel(mealType: MealType): string {
  return MEAL_TYPE_LABELS[mealType];
}

export function imageUrl(imagePath: string | null): string | null {
  return imagePath ? `/api/images/${imagePath}` : null;
}

export function avatarText(nickname: string): string {
  return Array.from(nickname.trim())[0] ?? '家';
}

export function formatQuantity(
  quantity: number | null,
  unit: string | null,
): string {
  if (quantity === null) return unit ? `适量${unit}` : '适量';
  const number = Number.isInteger(quantity)
    ? String(quantity)
    : String(quantity).replace(/\.0+$/, '');
  return unit ? `${number}${unit}` : number;
}
