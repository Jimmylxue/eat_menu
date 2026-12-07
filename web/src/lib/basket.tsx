import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { DishBriefDto, DishCategory } from '@eatmenu/shared';

const STORAGE_KEY = 'eatmenu-basket-v1';
const MAX_ITEMS = 10;

export interface BasketItem {
  dishId: string;
  name: string;
  category: DishCategory;
  imagePath: string | null;
  note: string;
}

interface BasketContextValue {
  items: BasketItem[];
  count: number;
  add: (
    dish: DishBriefDto,
    note?: string,
  ) => 'added' | 'exists' | 'limit';
  remove: (dishId: string) => void;
  updateNote: (dishId: string, note: string) => void;
  clear: () => void;
  has: (dishId: string) => boolean;
  full: boolean;
}

const BasketContext = createContext<BasketContextValue | null>(null);

function readStoredBasket(): BasketItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is BasketItem =>
          !!item &&
          typeof item === 'object' &&
          typeof (item as BasketItem).dishId === 'string' &&
          typeof (item as BasketItem).name === 'string',
      )
      .slice(0, MAX_ITEMS)
      .map((item) => ({ ...item, note: item.note ?? '' }));
  } catch {
    return [];
  }
}

export function BasketProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BasketItem[]>(readStoredBasket);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // 忽略本地存储不可用的场景
    }
  }, [items]);

  const value = useMemo<BasketContextValue>(
    () => ({
      items,
      count: items.length,
      full: items.length >= MAX_ITEMS,
      has: (dishId) => items.some((item) => item.dishId === dishId),
      add: (dish, note = '') => {
        if (items.some((item) => item.dishId === dish.id)) return 'exists';
        if (items.length >= MAX_ITEMS) return 'limit';
        setItems((current) => [
          ...current,
          {
            dishId: dish.id,
            name: dish.name,
            category: dish.category,
            imagePath: dish.imagePath,
            note,
          },
        ]);
        return 'added';
      },
      remove: (dishId) =>
        setItems((current) =>
          current.filter((item) => item.dishId !== dishId),
        ),
      updateNote: (dishId, note) =>
        setItems((current) =>
          current.map((item) =>
            item.dishId === dishId ? { ...item, note } : item,
          ),
        ),
      clear: () => setItems([]),
    }),
    [items],
  );

  return (
    <BasketContext.Provider value={value}>{children}</BasketContext.Provider>
  );
}

export function useBasket(): BasketContextValue {
  const context = useContext(BasketContext);
  if (!context) {
    throw new Error('useBasket 必须在 BasketProvider 内使用');
  }
  return context;
}
