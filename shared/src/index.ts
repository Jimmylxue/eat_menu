export const DISH_CATEGORIES = [
  'MEAT',
  'VEGETABLE',
  'SOUP',
  'STAPLE',
  'COLD',
  'DESSERT',
  'OTHER',
] as const;

export type DishCategory = (typeof DISH_CATEGORIES)[number];

export const DISH_CATEGORY_LABELS: Record<DishCategory, string> = {
  MEAT: '荤菜',
  VEGETABLE: '素菜',
  SOUP: '汤羹',
  STAPLE: '主食',
  COLD: '凉菜',
  DESSERT: '甜品',
  OTHER: '其他',
};

export const INGREDIENT_CATEGORIES = [
  'VEGETABLE',
  'MEAT',
  'SEAFOOD',
  'EGG_DAIRY',
  'SOY',
  'STAPLE',
  'CONDIMENT',
  'OTHER',
] as const;

export type IngredientCategory = (typeof INGREDIENT_CATEGORIES)[number];

export const INGREDIENT_CATEGORY_LABELS: Record<IngredientCategory, string> = {
  VEGETABLE: '蔬菜',
  MEAT: '肉禽',
  SEAFOOD: '水产',
  EGG_DAIRY: '蛋奶',
  SOY: '豆制品',
  STAPLE: '主食',
  CONDIMENT: '调料',
  OTHER: '其他',
};

export const ORDER_STATUSES = ['PENDING', 'COOKED', 'CANCELLED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: '待做',
  COOKED: '已上桌',
  CANCELLED: '已取消',
};

export const ORDER_ITEM_STATUSES = ['PENDING', 'COOKED', 'CANCELLED'] as const;
export type OrderItemStatus = (typeof ORDER_ITEM_STATUSES)[number];

export const ORDER_ITEM_STATUS_LABELS: Record<OrderItemStatus, string> = {
  PENDING: '待做',
  COOKED: '做了',
  CANCELLED: '没做',
};

export const MEMBER_ROLES = ['OWNER', 'MEMBER'] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const SHOPPING_ORDER_STATUSES = ['OPEN', 'COMPLETED'] as const;
export type ShoppingOrderStatus = (typeof SHOPPING_ORDER_STATUSES)[number];

export const SHOPPING_ITEM_STATUSES = ['PENDING', 'BOUGHT'] as const;
export type ShoppingItemStatus = (typeof SHOPPING_ITEM_STATUSES)[number];

export const WISH_STATUSES = ['OPEN', 'DONE'] as const;
export type WishStatus = (typeof WISH_STATUSES)[number];

export const COOK_SOURCES = ['ORDER', 'MANUAL'] as const;
export type CookSource = (typeof COOK_SOURCES)[number];

export const DISH_SORTS = ['RECENT', 'OLDEST_COOKED', 'MOST_COOKED'] as const;
export type DishSort = (typeof DISH_SORTS)[number];

export const AVATAR_COLORS = [
  '#C9553F',
  '#D98A3D',
  '#6B8E6E',
  '#5B7C99',
  '#9A6B8F',
  '#7A6A5A',
] as const;

export interface UserBriefDto {
  id: string;
  nickname: string;
  avatarColor: string;
}

export interface UserDto extends UserBriefDto {
  username: string;
}

export interface FamilyMembershipDto {
  familyId: string;
  familyName: string;
  role: MemberRole;
}

export interface MeDto {
  user: UserDto;
  family: FamilyMembershipDto | null;
}

export interface FamilyMemberDto extends UserBriefDto {
  membershipId: string;
  username: string;
  role: MemberRole;
  joinedAt: string;
}

export interface FamilyDto {
  id: string;
  name: string;
  inviteCode: string;
  ownerId: string;
  createdAt: string;
  members: FamilyMemberDto[];
}

export interface DishIngredientDto {
  id: string;
  ingredientId: string;
  name: string;
  category: IngredientCategory | null;
  quantity: number | null;
  unit: string | null;
  note: string | null;
  sort: number;
}

export interface DishDto {
  id: string;
  name: string;
  category: DishCategory;
  description: string;
  tags: string[];
  imagePath: string | null;
  archived: boolean;
  createdBy: UserBriefDto;
  updatedBy: UserBriefDto;
  cookedCount: number;
  lastCookedOn: string | null;
  daysSinceCooked: number | null;
  dishIngredients: DishIngredientDto[];
  createdAt: string;
  updatedAt: string;
}

export interface DishBriefDto {
  id: string;
  name: string;
  category: DishCategory;
  imagePath: string | null;
}

export interface IngredientDto {
  id: string;
  name: string;
  category: IngredientCategory | null;
  defaultUnit: string | null;
  note: string | null;
  needsBuy: boolean;
  buyNote: string | null;
  pendingShoppingItemId: string | null;
  usageCount: number;
  createdBy: UserBriefDto;
  createdAt: string;
}

export interface IngredientWithUsageDto extends IngredientDto {
  usageCount: number;
}

export interface RecognizedIngredientDto {
  name: string;
  category: IngredientCategory;
  exists: boolean;
}

export interface IngredientRecognitionDto {
  items: RecognizedIngredientDto[];
}

export interface BatchCreateIngredientsResultDto {
  created: IngredientDto[];
  skipped: string[];
}

export interface RecognizedDishIngredientDto {
  name: string;
  quantity: number | null;
  unit: string | null;
  category: IngredientCategory;
}

export interface DishRecognitionDto {
  name: string;
  category: DishCategory;
  description: string;
  tags: string[];
  ingredients: RecognizedDishIngredientDto[];
}

export interface OrderItemDto {
  id: string;
  dishId: string;
  note: string | null;
  status: OrderItemStatus;
  dish: DishBriefDto;
}

export interface OrderDto {
  id: string;
  requester: UserBriefDto;
  note: string | null;
  status: OrderStatus;
  items: OrderItemDto[];
  createdAt: string;
  updatedAt: string;
}

export interface WishDto {
  id: string;
  title: string;
  note: string | null;
  status: WishStatus;
  createdBy: UserBriefDto;
  acceptedDishId: string | null;
  acceptedDish: DishBriefDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface MostCookedDto {
  dish: DishDto;
  count: number;
}

export interface ShoppingBriefDto {
  id: string;
  name: string;
  buyNote: string | null;
}

export interface ShoppingItemDto {
  id: string;
  ingredientId: string | null;
  name: string;
  buyNote: string | null;
  status: ShoppingItemStatus;
  addedBy: UserBriefDto;
  boughtBy: UserBriefDto | null;
  boughtAt: string | null;
}

export interface ShoppingListDto {
  id: string;
  status: ShoppingOrderStatus;
  createdAt: string;
  completedAt: string | null;
  createdBy: UserBriefDto;
  completedBy: UserBriefDto | null;
  items: ShoppingItemDto[];
}

export interface ShoppingCurrentDto {
  list: ShoppingListDto | null;
}

export interface HomeDto {
  today: string;
  pendingOrders: OrderDto[];
  shoppingItems: ShoppingBriefDto[];
  longTimeNoEat: DishDto[];
  recentlyAdded: DishDto[];
  mostCookedThisMonth: MostCookedDto[];
  memberCount: number;
  inviteCode: string;
}

export interface CreateOrderItemPayload {
  dishId: string;
  note?: string;
}

export interface CreateOrderPayload {
  note?: string;
  items: CreateOrderItemPayload[];
}

export interface UpdateDishIngredientPayload {
  ingredientId: string;
  quantity?: number | null;
  unit?: string | null;
  note?: string | null;
}

export interface RandomDishesQuery {
  count?: number;
  categories?: DishCategory[];
  excludeRecentDays?: number;
}

export interface CookRecordDto {
  id: string;
  cookedOn: string;
  source: CookSource;
  createdBy: UserBriefDto;
}

export interface DishDetailDto extends DishDto {
  recentCooks: CookRecordDto[];
  cookedToday: boolean;
}

export interface AdminSessionDto {
  username: string;
}

export interface AdminOverviewDto {
  families: number;
  users: number;
  dishes: number;
  ingredients: number;
  mealOrders: number;
  shoppingOrders: number;
}

export interface AdminFamilyItemDto {
  id: string;
  name: string;
  inviteCode: string;
  ownerNickname: string;
  memberCount: number;
  createdAt: string;
}

export interface AdminUserItemDto {
  id: string;
  username: string;
  nickname: string;
  familyName: string | null;
  createdAt: string;
}

export interface AdminDishItemDto {
  id: string;
  name: string;
  category: DishCategory;
  familyName: string;
  archived: boolean;
  createdBy: string;
  createdAt: string;
}

export interface AdminOrderItemDto {
  id: string;
  requester: string;
  familyName: string;
  status: OrderStatus;
  dishCount: number;
  createdAt: string;
}

export interface AdminShoppingOrderDto {
  id: string;
  familyName: string;
  status: ShoppingOrderStatus;
  itemCount: number;
  boughtCount: number;
  createdAt: string;
  completedAt: string | null;
}

export interface AdminIngredientDto {
  id: string;
  familyId: string;
  familyName: string;
  name: string;
  category: IngredientCategory | null;
  defaultUnit: string | null;
  note: string | null;
  usageCount: number;
  createdAt: string;
}

export type AdminCertState = 'valid' | 'expiring' | 'expired' | 'error';

export interface AdminCertDto {
  domain: string;
  expiresAt: string | null;
  daysLeft: number | null;
  state: AdminCertState;
  error: string | null;
}

export interface AdminBatchCreateIngredientsResultDto {
  created: AdminIngredientDto[];
  skipped: string[];
}
