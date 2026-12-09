import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  BatchCreateIngredientsResultDto,
  CreateOrderPayload,
  DishCategory,
  DishDetailDto,
  DishDto,
  DishRecognitionDto,
  DishSort,
  FamilyDto,
  HomeDto,
  IngredientCategory,
  IngredientDto,
  IngredientRecognitionDto,
  MeDto,
  OrderDto,
  ShoppingCurrentDto,
  ShoppingListDto,
  UserDto,
  WishDto,
  WishStatus,
} from '@eatmenu/shared';
import { api, apiGet, apiJson, buildQuery } from './client';

export const queryKeys = {
  me: ['me'] as const,
  home: ['home'] as const,
  dishes: ['dishes'] as const,
  dish: (id: string) => ['dish', id] as const,
  ingredients: ['ingredients'] as const,
  orders: ['orders'] as const,
  shopping: ['shopping'] as const,
  wishes: ['wishes'] as const,
  family: ['family'] as const,
};

export interface DishListParams {
  search?: string;
  category?: DishCategory;
  tag?: string;
  sort?: DishSort;
}

export interface OrderListParams {
  scope?: 'upcoming' | 'history';
  limit?: number;
}

export interface DishFormValues {
  name: string;
  category: DishCategory;
  description: string;
  tags: string[];
  ingredients: Array<{
    ingredientId: string;
    quantity?: number | null;
    unit?: string | null;
    note?: string | null;
  }>;
}

export function buildDishFormData(
  values: DishFormValues,
  photo: File | null,
  removeImage: boolean,
): FormData {
  const form = new FormData();
  form.append('name', values.name);
  form.append('category', values.category);
  form.append('description', values.description);
  form.append('tags', JSON.stringify(values.tags));
  form.append(
    'ingredients',
    JSON.stringify(
      values.ingredients.map((row) => ({
        ingredientId: row.ingredientId,
        quantity: row.quantity ?? null,
        unit: row.unit || null,
        note: row.note || null,
      })),
    ),
  );
  if (photo) form.append('photo', photo);
  if (removeImage) form.append('removeImage', 'true');
  return form;
}

export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => apiGet<MeDto>('/auth/me'),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { username: string; password: string }) =>
      apiJson<MeDto>('/auth/login', 'POST', body),
    onSuccess: (me) => {
      queryClient.setQueryData(queryKeys.me, me);
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      username: string;
      password: string;
      nickname: string;
    }) => apiJson<MeDto>('/auth/register', 'POST', body),
    onSuccess: (me) => {
      queryClient.setQueryData(queryKeys.me, me);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiJson<void>('/auth/logout', 'POST'),
    onSuccess: () => {
      queryClient.clear();
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { nickname?: string; avatarColor?: string }) =>
      apiJson<UserDto>('/auth/profile', 'PATCH', body),
    onSuccess: (user) => {
      queryClient.setQueryData<MeDto>(queryKeys.me, (current) =>
        current ? { ...current, user } : current,
      );
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: {
      currentPassword: string;
      newPassword: string;
    }) => apiJson<void>('/auth/password', 'PATCH', body),
  });
}

export function useHome() {
  return useQuery({
    queryKey: queryKeys.home,
    queryFn: () => apiGet<HomeDto>('/home'),
  });
}

export function useDishes(params: DishListParams = {}) {
  return useQuery({
    queryKey: [...queryKeys.dishes, params],
    queryFn: () =>
      apiGet<DishDto[]>(`/dishes${buildQuery({ ...params })}`),
  });
}

export function useDish(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.dish(id ?? ''),
    queryFn: () => apiGet<DishDetailDto>(`/dishes/${id}`),
    enabled: !!id,
  });
}

function invalidateDishData(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.dishes });
  void queryClient.invalidateQueries({ queryKey: ['dish'] });
  void queryClient.invalidateQueries({ queryKey: queryKeys.home });
}

export function useCreateDish() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (form: FormData) =>
      api<DishDetailDto>('/dishes', { method: 'POST', body: form }),
    onSuccess: (dish) => {
      invalidateDishData(queryClient);
      queryClient.setQueryData(queryKeys.dish(dish.id), dish);
    },
  });
}

export function useUpdateDish() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, form }: { id: string; form: FormData }) =>
      api<DishDetailDto>(`/dishes/${id}`, {
        method: 'PATCH',
        body: form,
      }),
    onSuccess: (dish) => {
      invalidateDishData(queryClient);
      queryClient.setQueryData(queryKeys.dish(dish.id), dish);
    },
  });
}

export function useArchiveDish() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiJson<DishDetailDto>(`/dishes/${id}`, 'DELETE'),
    onSuccess: (dish) => {
      invalidateDishData(queryClient);
      queryClient.setQueryData(queryKeys.dish(dish.id), dish);
    },
  });
}

export function useRestoreDish() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiJson<DishDetailDto>(`/dishes/${id}/restore`, 'PATCH'),
    onSuccess: (dish) => {
      invalidateDishData(queryClient);
      queryClient.setQueryData(queryKeys.dish(dish.id), dish);
    },
  });
}

export function useCookDish() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiJson<DishDetailDto>(`/dishes/${id}/cook`, 'POST', {}),
    onSuccess: (dish) => {
      invalidateDishData(queryClient);
      queryClient.setQueryData(queryKeys.dish(dish.id), dish);
    },
  });
}

export function useRecognizeDish() {
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('photo', file);
      return api<DishRecognitionDto>('/dishes/recognize', {
        method: 'POST',
        body: form,
      });
    },
  });
}

export function useRandomDishes() {  return useMutation({
    mutationFn: (params: {
      count: number;
      categories?: DishCategory[];
      excludeRecentDays: number;
    }) =>
      apiGet<DishDto[]>(
        `/dishes/random${buildQuery({
          count: params.count,
          categories: params.categories?.join(','),
          excludeRecentDays: params.excludeRecentDays,
        })}`,
      ),
  });
}

export function useIngredients(search?: string) {
  return useQuery({
    queryKey: [...queryKeys.ingredients, search ?? ''],
    queryFn: () =>
      apiGet<IngredientDto[]>(`/ingredients${buildQuery({ search })}`),
  });
}

export function useCreateIngredient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      name: string;
      category?: IngredientCategory | null;
      defaultUnit?: string | null;
      note?: string | null;
    }) => apiJson<IngredientDto>('/ingredients', 'POST', body),
    onSuccess: (ingredient) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.ingredients,
      });
      queryClient.setQueryData(queryKeys.ingredients, (current: unknown) =>
        Array.isArray(current) ? [...current, ingredient] : current,
      );
    },
  });
}

export function useUpdateIngredient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: {
        name: string;
        category?: IngredientCategory | null;
        defaultUnit?: string | null;
        note?: string | null;
      };
    }) => apiJson<IngredientDto>(`/ingredients/${id}`, 'PATCH', body),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.ingredients,
      });
      invalidateDishData(queryClient);
    },
  });
}

export function useDeleteIngredient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiJson<void>(`/ingredients/${id}`, 'DELETE'),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.ingredients,
      });
      invalidateDishData(queryClient);
    },
  });
}

export function useRecognizeIngredients() {
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('photo', file);
      return api<IngredientRecognitionDto>('/ingredients/recognize', {
        method: 'POST',
        body: form,
      });
    },
  });
}

export function useBatchCreateIngredients() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      items: Array<{ name: string; category?: IngredientCategory | null }>,
    ) =>
      apiJson<BatchCreateIngredientsResultDto>('/ingredients/batch', 'POST', {
        items,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.ingredients,
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.home });
    },
  });
}

function invalidateShoppingData(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
  void queryClient.invalidateQueries({ queryKey: queryKeys.ingredients });
  void queryClient.invalidateQueries({ queryKey: queryKeys.home });
}

export function useShoppingCurrent() {
  return useQuery({
    queryKey: [...queryKeys.shopping, 'current'],
    queryFn: async () => {
      const data = await apiGet<ShoppingCurrentDto>('/shopping/current');
      return data.list;
    },
  });
}

export function useShoppingHistory(enabled: boolean) {
  return useQuery({
    queryKey: [...queryKeys.shopping, 'history'],
    queryFn: () => apiGet<ShoppingListDto[]>('/shopping/history?limit=10'),
    enabled,
  });
}

export function useAddShoppingItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { ingredientId: string; buyNote?: string | null }) =>
      apiJson<ShoppingListDto>('/shopping/items', 'POST', body),
    onSuccess: () => invalidateShoppingData(queryClient),
  });
}

export function useRemoveShoppingItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) =>
      apiJson<ShoppingCurrentDto>(`/shopping/items/${itemId}`, 'DELETE'),
    onSuccess: () => invalidateShoppingData(queryClient),
  });
}

export function useMarkShoppingBought() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) =>
      apiJson<ShoppingListDto>(`/shopping/items/${itemId}`, 'PATCH', {
        status: 'BOUGHT',
      }),
    onSuccess: () => invalidateShoppingData(queryClient),
  });
}

export function useCompleteShopping() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiJson<void>('/shopping/complete', 'POST', {}),
    onSuccess: () => invalidateShoppingData(queryClient),
  });
}

export function useOrders(params: OrderListParams) {
  return useQuery({
    queryKey: [...queryKeys.orders, params],
    queryFn: () =>
      apiGet<OrderDto[]>(`/orders${buildQuery({ ...params })}`),
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateOrderPayload) =>
      apiJson<OrderDto>('/orders', 'POST', body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      void queryClient.invalidateQueries({ queryKey: queryKeys.home });
      invalidateDishData(queryClient);
    },
  });
}

export function useUpdateOrderItemStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      itemId,
      status,
    }: {
      itemId: string;
      status: 'COOKED' | 'CANCELLED';
    }) =>
      apiJson<OrderDto>(`/orders/items/${itemId}/status`, 'PATCH', {
        status,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      void queryClient.invalidateQueries({ queryKey: queryKeys.home });
      invalidateDishData(queryClient);
    },
  });
}

export function useWishes(status?: WishStatus) {
  return useQuery({
    queryKey: [...queryKeys.wishes, status ?? 'ALL'],
    queryFn: () =>
      apiGet<WishDto[]>(`/wishes${buildQuery({ status })}`),
  });
}

export function useCreateWish() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { title: string; note?: string }) =>
      apiJson<WishDto>('/wishes', 'POST', body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.wishes });
    },
  });
}

export function useUpdateWishStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: WishStatus;
    }) => apiJson<WishDto>(`/wishes/${id}/status`, 'PATCH', { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.wishes });
    },
  });
}

export function useConvertWish() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiJson<WishDto>(`/wishes/${id}/convert`, 'POST'),
    onSuccess: (wish) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.wishes });
      invalidateDishData(queryClient);
      if (wish.acceptedDishId) {
        queryClient.setQueryData(queryKeys.dish(wish.acceptedDishId), undefined);
      }
    },
  });
}

export function useFamily() {
  return useQuery({
    queryKey: queryKeys.family,
    queryFn: () => apiGet<FamilyDto>('/families/mine'),
  });
}

function setFamilyOnMe(
  queryClient: ReturnType<typeof useQueryClient>,
  family: FamilyDto,
) {
  queryClient.setQueryData<MeDto>(queryKeys.me, (current) => {
    if (!current) return current;
    const role =
      family.ownerId === current.user.id
        ? ('OWNER' as const)
        : ('MEMBER' as const);
    return {
      ...current,
      family: {
        familyId: family.id,
        familyName: family.name,
        role,
      },
    };
  });
  queryClient.setQueryData(queryKeys.family, family);
}

export function useCreateFamily() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string }) =>
      apiJson<FamilyDto>('/families', 'POST', body),
    onSuccess: (family) => setFamilyOnMe(queryClient, family),
  });
}

export function useJoinFamily() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { inviteCode: string }) =>
      apiJson<FamilyDto>('/families/join', 'POST', body),
    onSuccess: (family) => setFamilyOnMe(queryClient, family),
  });
}

export function useRenameFamily() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string }) =>
      apiJson<FamilyDto>('/families/mine', 'PATCH', body),
    onSuccess: (family) => setFamilyOnMe(queryClient, family),
  });
}

export function useRegenerateInviteCode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiJson<FamilyDto>('/families/invite-code', 'POST'),
    onSuccess: (family) => setFamilyOnMe(queryClient, family),
  });
}

export function useResetMemberPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      membershipId,
      newPassword,
    }: {
      membershipId: string;
      newPassword: string;
    }) =>
      apiJson<void>(
        `/families/members/${membershipId}/password`,
        'PATCH',
        { newPassword },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.family });
    },
  });
}

export function useRemoveMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (membershipId: string) =>
      apiJson<void>(`/families/members/${membershipId}`, 'DELETE'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.family });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me });
      void queryClient.invalidateQueries({ queryKey: queryKeys.home });
    },
  });
}

function clearFamilyState(queryClient: ReturnType<typeof useQueryClient>) {
  for (const key of [
    queryKeys.me,
    queryKeys.family,
    queryKeys.home,
    queryKeys.dishes,
    queryKeys.ingredients,
    queryKeys.orders,
    queryKeys.shopping,
    queryKeys.wishes,
  ]) {
    void queryClient.invalidateQueries({ queryKey: key });
  }
}

export function useLeaveFamily() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiJson<void>('/families/leave', 'POST'),
    onSuccess: () => clearFamilyState(queryClient),
  });
}

export function useDissolveFamily() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiJson<void>('/families/mine', 'DELETE'),
    onSuccess: () => clearFamilyState(queryClient),
  });
}
