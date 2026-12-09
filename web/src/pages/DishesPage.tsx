import { useDeferredValue, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Carrot,
  Check,
  Plus,
  Search,
  SlidersHorizontal,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  DISH_CATEGORIES,
  DISH_CATEGORY_LABELS,
  type DishCategory,
  type DishSort,
} from '@eatmenu/shared';
import { useDishes } from '../api/hooks';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { DishCard } from '../components/DishCard';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { PageSpinner, SkeletonCard } from '../components/Loading';
import { Sheet } from '../components/Sheet';
import { useBasket } from '../lib/basket';

const SORT_LABELS: Record<DishSort, string> = {
  RECENT: '最近添加',
  OLDEST_COOKED: '最久没吃',
  MOST_COOKED: '做过最多',
};

const SORT_OPTIONS: DishSort[] = ['RECENT', 'OLDEST_COOKED', 'MOST_COOKED'];

function isSort(value: string | null): value is DishSort {
  return value === 'RECENT' || value === 'OLDEST_COOKED' || value === 'MOST_COOKED';
}

function isCategory(value: string | null): value is DishCategory {
  return DISH_CATEGORIES.includes(value as DishCategory);
}

export function DishesPage() {
  const [searchParams] = useSearchParams();
  const basket = useBasket();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [category, setCategory] = useState<DishCategory | 'ALL'>(() => {
    const value = searchParams.get('category');
    return isCategory(value) ? value : 'ALL';
  });
  const [sort, setSort] = useState<DishSort>(() => {
    const value = searchParams.get('sort');
    return isSort(value) ? value : 'RECENT';
  });
  const [tag, setTag] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);

  const dishes = useDishes({
    search: deferredSearch.trim() || undefined,
    category: category === 'ALL' ? undefined : category,
    tag: tag ?? undefined,
    sort,
  });

  const tags = useMemo(() => {
    const values = new Set<string>();
    for (const dish of dishes.data ?? []) {
      for (const dishTag of dish.tags) values.add(dishTag);
    }
    return [...values].slice(0, 20);
  }, [dishes.data]);

  const activeFilters = (sort !== 'RECENT' ? 1 : 0) + (tag ? 1 : 0);
  const hasFilters = activeFilters > 0 || category !== 'ALL' || !!search.trim();

  return (
    <>
      <div className="animate-fade-up pb-6">
        <div className="flex items-start justify-between px-5 pt-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#b28a6e]">
            家里的菜单
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-ink">
            会做的菜
          </h1>
          {dishes.data && (
            <p className="mt-1 text-[12px] text-muted">
              一共记下了 {dishes.data.length} 道菜
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/ingredients"
            aria-label="食材库"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/65 text-[#8a7764] transition hover:bg-white"
          >
            <Carrot className="h-[19px] w-[19px]" />
          </Link>
          <Link
            to="/dishes/new"
            aria-label="添加菜品"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white shadow-[0_8px_18px_-8px_rgba(201,85,63,0.7)] transition active:scale-95"
          >
            <Plus className="h-5 w-5" />
          </Link>
        </div>
      </div>

      <div className="px-5 pt-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b2a08d]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="找找家里的菜，比如「番茄」"
            className="h-11 w-full rounded-2xl border border-line bg-paper pl-10 pr-10 text-[14px] text-ink outline-none placeholder:text-[#b5a696] focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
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

        <div className="mt-3 flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto pb-1">
              <Chip
                active={category === 'ALL'}
                onClick={() => setCategory('ALL')}
              >
                全部
              </Chip>
              {DISH_CATEGORIES.map((value) => (
                <Chip
                  key={value}
                  active={category === value}
                  onClick={() => setCategory(value)}
                >
                  {DISH_CATEGORY_LABELS[value]}
                </Chip>
              ))}
            </div>
            <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-cream to-transparent" />
          </div>
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line bg-paper px-3 text-[12px] font-medium text-muted transition hover:border-brand/40 hover:text-ink"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            筛选
            {activeFilters > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] text-white">
                {activeFilters}
              </span>
            )}
          </button>
        </div>
      </div>

      {tag && (
        <div className="mt-2 flex items-center gap-2 px-5">
          <span className="text-[11px] text-muted">标签</span>
          <button
            type="button"
            onClick={() => setTag(null)}
            className="inline-flex h-7 items-center gap-1 rounded-full bg-apricot-soft px-2.5 text-[12px] text-[#95602a]"
          >
            {tag}
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {dishes.isPending && (
        <div className="mt-5 grid grid-cols-2 gap-3.5 px-5">
          {Array.from({ length: 6 }).map((_, index) => (
            <SkeletonCard key={index} className="aspect-[4/3.6]" />
          ))}
          <PageSpinner label="正在翻菜单…" />
        </div>
      )}

      {dishes.isError && (
        <ErrorState
          error={dishes.error}
          onRetry={() => void dishes.refetch()}
          title="菜单没翻出来"
        />
      )}

      {dishes.data && dishes.data.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3.5 px-5">
          {dishes.data.map((dish) => (
            <DishCard key={dish.id} dish={dish} />
          ))}
        </div>
      )}

      {dishes.data && dishes.data.length === 0 && (
        <div className="px-5 pt-5">
          {hasFilters ? (
            <EmptyState
              icon={Search}
              title="没有找到这道菜"
              description="换个关键词，或把筛选放松一点，再翻翻家里的菜单。"
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setCategory('ALL');
                    setSort('RECENT');
                    setTag(null);
                  }}
                >
                  清空筛选
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={UtensilsCrossed}
              title="先把家里的拿手菜记下来"
              description="从最常做的那几道开始，菜谱会越用越像你们家的样子。"
              action={
                <Link
                  to="/dishes/new"
                  className="inline-flex h-11 items-center gap-2 rounded-2xl bg-brand px-4 text-[15px] font-medium text-white shadow-[0_10px_24px_-10px_rgba(201,85,63,0.65)]"
                >
                  <Plus className="h-4 w-4" />
                  添加第一道菜
                </Link>
              }
            />
          )}
        </div>
      )}

      </div>

      {basket.count > 0 && (
        <div className="fixed bottom-[calc(74px+env(safe-area-inset-bottom))] left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 px-4">
          <div className="flex items-center gap-3 rounded-[20px] border border-white/70 bg-[#2c2520]/95 px-4 py-2.5 shadow-[0_14px_30px_-12px_rgba(44,37,32,0.6)] backdrop-blur">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-[13px] font-semibold text-white">
              {basket.count}
            </span>
            <span className="flex-1 text-[13px] text-white/85">
              已经挑好 {basket.count} 道菜
            </span>
            <Link
              to="/order"
              className="inline-flex h-9 items-center rounded-xl bg-white px-3.5 text-[13px] font-semibold text-ink"
            >
              去点菜
            </Link>
          </div>
        </div>
      )}

      <Sheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="筛选菜单"
        description="按记忆和习惯，把想找的菜翻出来。"
      >
        <div className="space-y-6 pb-3">
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
              <ArrowUpDown className="h-4 w-4 text-muted" />
              排序
            </h3>
            <div className="overflow-hidden rounded-2xl border border-line bg-paper">
              {SORT_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSort(option)}
                  className="flex w-full items-center justify-between border-b border-line/60 px-4 py-3 text-left text-[14px] text-ink-soft last:border-0"
                >
                  {SORT_LABELS[option]}
                  {sort === option && (
                    <Check className="h-4 w-4 text-brand" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {tags.length > 0 && (
            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-ink">标签</h3>
              <div className="flex flex-wrap gap-2">
                {tags.map((value) => (
                  <Chip
                    key={value}
                    active={tag === value}
                    onClick={() =>
                      setTag((current) =>
                        current === value ? null : value,
                      )
                    }
                  >
                    {value}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          <Button
            block
            variant="secondary"
            onClick={() => {
              setSort('RECENT');
              setTag(null);
              setFilterOpen(false);
            }}
          >
            恢复默认
          </Button>
          <Button block onClick={() => setFilterOpen(false)}>
            看看筛选结果
          </Button>
        </div>
      </Sheet>
    </>
  );
}
