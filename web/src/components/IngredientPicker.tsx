import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import {
  INGREDIENT_CATEGORIES,
  INGREDIENT_CATEGORY_LABELS,
  type IngredientCategory,
} from '@eatmenu/shared';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { cn } from '../lib/cn';

type CategoryFilter = 'ALL' | IngredientCategory;

export interface IngredientOption {
  id: string;
  name: string;
  category: IngredientCategory | null;
  defaultUnit: string | null;
}

export function IngredientPicker({
  open,
  onClose,
  ingredients,
  selectedId,
  usedIds = [],
  onSelect,
  onCreateRequest,
}: {
  open: boolean;
  onClose: () => void;
  ingredients: IngredientOption[];
  selectedId?: string;
  usedIds?: string[];
  onSelect: (ingredient: IngredientOption) => void;
  onCreateRequest?: (prefillName: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('ALL');

  useEffect(() => {
    if (!open) {
      setSearch('');
      setCategory('ALL');
    }
  }, [open]);

  const usedSet = useMemo(() => new Set(usedIds), [usedIds]);
  const keyword = search.trim().toLowerCase();

  const counts = useMemo(() => {
    const map = new Map<IngredientCategory, number>();
    for (const item of ingredients) {
      const key = item.category ?? 'OTHER';
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [ingredients]);

  const groups = useMemo(() => {
    return INGREDIENT_CATEGORIES.map((cat) => ({
      category: cat,
      items: ingredients.filter(
        (item) =>
          (item.category ?? 'OTHER') === cat &&
          (category === 'ALL' || category === cat) &&
          (!keyword || item.name.toLowerCase().includes(keyword)),
      ),
    })).filter((group) => group.items.length > 0);
  }, [ingredients, category, keyword]);

  const filteredCount = groups.reduce(
    (sum, group) => sum + group.items.length,
    0,
  );

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="选择食材"
      description="按分类浏览，或直接搜索食材名称。"
    >
      <div className="space-y-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b2a08d]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="搜索食材，比如「五花肉」"
            className="h-11 w-full rounded-2xl border border-line bg-paper pl-10 pr-10 text-[14px] text-ink outline-none placeholder:text-[#b5a696] focus:border-brand/50"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="清空搜索"
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-black/[0.04]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory('ALL')}
            className={cn(
              'h-8 rounded-full px-3 text-[12px] font-medium transition',
              category === 'ALL'
                ? 'bg-brand text-white'
                : 'bg-white/70 text-muted hover:text-ink',
            )}
          >
            全部 {ingredients.length}
          </button>
          {INGREDIENT_CATEGORIES.map((cat) => {
            const count = counts.get(cat) ?? 0;
            if (count === 0) return null;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'h-8 rounded-full px-3 text-[12px] font-medium transition',
                  category === cat
                    ? 'bg-brand text-white'
                    : 'bg-white/70 text-muted hover:text-ink',
                )}
              >
                {INGREDIENT_CATEGORY_LABELS[cat]} {count}
              </button>
            );
          })}
        </div>

        {filteredCount === 0 ? (
          <div className="space-y-3 rounded-2xl border border-dashed border-[#dfcfbc] bg-[#fdf8f0] px-4 py-8 text-center">
            <p className="text-[12.5px] text-muted">
              {ingredients.length === 0
                ? '食材库还是空的，先新建一个吧'
                : keyword
                  ? `没有找到「${search.trim()}」`
                  : '这个分类下还没有食材'}
            </p>
            {onCreateRequest && (
              <Button
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => onCreateRequest(search.trim())}
              >
                新建食材{keyword ? `「${search.trim()}」` : ''}
              </Button>
            )}
          </div>
        ) : (
          <div className="no-scrollbar max-h-[46dvh] space-y-3 overflow-y-auto">
            {groups.map((group) => (
              <section key={group.category}>
                <h3 className="mb-1.5 flex items-center gap-1.5 px-1 text-[12px] font-semibold text-ink-soft">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand/60" />
                  {INGREDIENT_CATEGORY_LABELS[group.category]}
                  <span className="text-[10px] font-normal text-muted">
                    {group.items.length}
                  </span>
                </h3>
                <div className="divide-y divide-[#efe3d5] overflow-hidden rounded-[16px] border border-[#eadccb]/75 bg-paper">
                  {group.items.map((item) => {
                    const isUsed = usedSet.has(item.id);
                    const isSelected = item.id === selectedId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={isUsed}
                        onClick={() => onSelect(item)}
                        className={cn(
                          'flex w-full items-center gap-2.5 px-4 py-2.5 text-left transition',
                          isUsed ? 'opacity-45' : 'hover:bg-[#fdf8f0]',
                        )}
                      >
                        <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">
                          {item.name}
                        </span>
                        {item.defaultUnit && (
                          <span className="shrink-0 text-[10.5px] text-muted">
                            {item.defaultUnit}
                          </span>
                        )}
                        {isUsed ? (
                          <span className="shrink-0 text-[10px] text-muted">
                            已添加
                          </span>
                        ) : isSelected ? (
                          <Check className="h-4 w-4 shrink-0 text-sage" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        {onCreateRequest && filteredCount > 0 && (
          <button
            type="button"
            onClick={() => onCreateRequest('')}
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#dfcfbc] text-[12.5px] font-medium text-muted transition hover:border-brand/40 hover:text-ink"
          >
            <Plus className="h-3.5 w-3.5" />
            没找到？新建食材
          </button>
        )}
      </div>
    </Sheet>
  );
}
