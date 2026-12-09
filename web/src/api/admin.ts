import type {
  AdminCertDto,
  AdminDishItemDto,
  AdminFamilyItemDto,
  AdminIngredientDto,
  AdminOrderItemDto,
  AdminOverviewDto,
  AdminSessionDto,
  AdminShoppingOrderDto,
  AdminUserItemDto,
  AdminBatchCreateIngredientsResultDto,
  DishCategory,
  DishDetailDto,
  DishRecognitionDto,
  IngredientCategory,
  IngredientRecognitionDto,
} from '@eatmenu/shared';

export class AdminApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
  }
}

async function adminFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (
    init.body !== undefined &&
    !(init.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`/api/admin${path}`, {
    credentials: 'include',
    ...init,
    headers,
  });
  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '');
  if (!response.ok) {
    const rawMessage =
      payload && typeof payload === 'object'
        ? (payload as { message?: unknown }).message
        : null;
    const message = Array.isArray(rawMessage)
      ? rawMessage.filter((item) => typeof item === 'string').join('；')
      : typeof rawMessage === 'string'
        ? rawMessage
        : `请求失败（${response.status}）`;
    throw new AdminApiError(message, response.status);
  }
  return payload as T;
}

export function adminMe(): Promise<AdminSessionDto> {
  return adminFetch<AdminSessionDto>('/me');
}

export function adminLogin(body: {
  username: string;
  password: string;
}): Promise<AdminSessionDto> {
  return adminFetch<AdminSessionDto>('/login', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function adminLogout(): Promise<void> {
  return adminFetch<void>('/logout', { method: 'POST' });
}

export function adminOverview(): Promise<AdminOverviewDto> {
  return adminFetch<AdminOverviewDto>('/overview');
}

export function adminFamilies(): Promise<AdminFamilyItemDto[]> {
  return adminFetch<AdminFamilyItemDto[]>('/families');
}

export function adminUsers(search?: string): Promise<AdminUserItemDto[]> {
  const suffix = search ? `?search=${encodeURIComponent(search)}` : '';
  return adminFetch<AdminUserItemDto[]>(`/users${suffix}`);
}

export function adminDishes(search?: string): Promise<AdminDishItemDto[]> {
  const suffix = search ? `?search=${encodeURIComponent(search)}` : '';
  return adminFetch<AdminDishItemDto[]>(`/dishes${suffix}`);
}

export function adminOrders(): Promise<AdminOrderItemDto[]> {
  return adminFetch<AdminOrderItemDto[]>('/orders');
}

export function adminShoppingOrders(): Promise<AdminShoppingOrderDto[]> {
  return adminFetch<AdminShoppingOrderDto[]>('/shopping-orders');
}

export function adminCerts(): Promise<AdminCertDto[]> {
  return adminFetch<AdminCertDto[]>('/certs');
}

export function adminRecognizeDish(file: File): Promise<DishRecognitionDto> {
  const form = new FormData();
  form.append('photo', file);
  return adminFetch<DishRecognitionDto>('/dishes/recognize', {
    method: 'POST',
    body: form,
  });
}

export interface AdminDishCreateInput {
  familyId: string;
  name: string;
  category: DishCategory;
  description: string;
  tags: string[];
  photo?: File | null;
}

export function adminCreateDish(
  input: AdminDishCreateInput,
): Promise<DishDetailDto> {
  const form = new FormData();
  form.append('familyId', input.familyId);
  form.append('name', input.name);
  form.append('category', input.category);
  form.append('description', input.description);
  form.append('tags', JSON.stringify(input.tags));
  if (input.photo) form.append('photo', input.photo);
  return adminFetch<DishDetailDto>('/dishes', {
    method: 'POST',
    body: form,
  });
}

export interface AdminIngredientFilters {
  search?: string;
  category?: IngredientCategory;
  familyId?: string;
  usage?: 'used' | 'unused';
}

export function adminIngredients(
  filters: AdminIngredientFilters = {},
): Promise<AdminIngredientDto[]> {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.category) params.set('category', filters.category);
  if (filters.familyId) params.set('familyId', filters.familyId);
  if (filters.usage) params.set('usage', filters.usage);
  const suffix = params.toString() ? `?${params.toString()}` : '';
  return adminFetch<AdminIngredientDto[]>(`/ingredients${suffix}`);
}

export interface AdminIngredientInput {
  name: string;
  category: IngredientCategory | null;
  defaultUnit: string | null;
  note: string | null;
}

export function adminCreateIngredient(
  body: AdminIngredientInput & { familyId: string },
): Promise<AdminIngredientDto> {
  return adminFetch<AdminIngredientDto>('/ingredients', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function adminUpdateIngredient(
  id: string,
  body: AdminIngredientInput,
): Promise<AdminIngredientDto> {
  return adminFetch<AdminIngredientDto>(`/ingredients/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export function adminDeleteIngredient(id: string): Promise<void> {
  return adminFetch<void>(`/ingredients/${id}`, { method: 'DELETE' });
}

export function adminRecognizeIngredients(
  file: File,
  familyId?: string,
): Promise<IngredientRecognitionDto> {
  const form = new FormData();
  form.append('photo', file);
  if (familyId) form.append('familyId', familyId);
  return adminFetch<IngredientRecognitionDto>('/ingredients/recognize', {
    method: 'POST',
    body: form,
  });
}

export function adminBatchCreateIngredients(
  familyId: string,
  items: Array<{ name: string; category?: IngredientCategory | null }>,
): Promise<AdminBatchCreateIngredientsResultDto> {
  return adminFetch<AdminBatchCreateIngredientsResultDto>(
    '/ingredients/batch',
    {
      method: 'POST',
      body: JSON.stringify({ familyId, items }),
    },
  );
}
