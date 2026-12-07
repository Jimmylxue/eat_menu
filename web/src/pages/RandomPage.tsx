import { useState } from 'react';
import {
  Ban,
  Check,
  Sparkles,
  UtensilsCrossed,
  Wand2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  DISH_CATEGORIES,
  DISH_CATEGORY_LABELS,
  type DishCategory,
  type DishDto,
} from '@eatmenu/shared';
import { useRandomDishes } from '../api/hooks';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { DishCard } from '../components/DishCard';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { useBasket } from '../lib/basket';
import { cn } from '../lib/cn';

export function RandomPage() {
  const navigate = useNavigate();
  const basket = useBasket();
  const random = useRandomDishes();
  const [categories, setCategories] = useState<DishCategory[]>([]);
  const [count, setCount] = useState(1);
  const [excludeRecent, setExcludeRecent] = useState(true);
  const [results, setResults] = useState<DishDto[] | null>(null);

  const toggleCategory = (category: DishCategory) => {
    setCategories((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category],
    );
  };

  const roll = async () => {
    try {
      const picked = await random.mutateAsync({
        count,
        categories: categories.length > 0 ? categories : undefined,
        excludeRecentDays: excludeRecent ? 3 : 0,
      });
      setResults(picked);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : '摇不出来，再试一次',
      );
    }
  };

  const addAll = () => {
    if (!results || results.length === 0) return;
    let added = 0;
    let limit = false;
    for (const dish of results) {
      const result = basket.add({
        id: dish.id,
        name: dish.name,
        category: dish.category,
        imagePath: dish.imagePath,
      });
      if (result === 'added') added += 1;
      if (result === 'limit') limit = true;
    }
    if (added > 0) {
      toast.success(`已加入 ${added} 道菜`);
      navigate('/order');
    } else if (limit) {
      toast('点菜篮已经满了，一次最多 10 道菜');
    } else {
      toast('这些菜已经在点菜篮里了');
      navigate('/order');
    }
  };

  return (
    <div className="animate-fade-up pb-8">
      <PageHeader
        title="今天吃什么"
        subtitle="让家里的菜谱替你们摇一道"
        backTo="/"
      />

      <div className="px-5 pt-2">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#2c2520] via-[#3a2e26] to-[#5c4434] px-5 pb-6 pt-6 text-white shadow-[0_22px_44px_-26px_rgba(44,37,32,0.8)]">
          <div className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-16 left-8 h-36 w-36 rounded-full bg-[#e9a15c]/18 blur-2xl" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#f2c49a]">
                选择困难救星
              </p>
              <h1 className="mt-2 max-w-[240px] text-[26px] font-semibold leading-[1.25] tracking-tight text-balance">
                摇一道，好久没吃的家常味
              </h1>
            </div>
            <div className="animate-steam flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#e9a15c]/35 bg-[#e9a15c]/15 text-[#f2c49a]">
              <Sparkles className="h-7 w-7" />
            </div>
          </div>
          <p className="mt-4 max-w-[290px] text-[12px] leading-relaxed text-white/65">
            越久没做的菜，被摇中的机会越大。摇完可以直接放进点菜篮。
          </p>
        </div>

        <section className="mt-5 rounded-[24px] border border-[#eadccb]/75 bg-paper p-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-ink">从哪些菜里摇</h2>
              <button
                type="button"
                onClick={() => setCategories([])}
                className="text-[11px] text-muted hover:text-brand"
              >
                全部分类
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Chip
                active={categories.length === 0}
                onClick={() => setCategories([])}
              >
                全部
              </Chip>
              {DISH_CATEGORIES.map((category) => (
                <Chip
                  key={category}
                  active={categories.includes(category)}
                  onClick={() => toggleCategory(category)}
                >
                  {DISH_CATEGORY_LABELS[category]}
                </Chip>
              ))}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between">
            <div>
              <h2 className="text-[13px] font-semibold text-ink">摇几道</h2>
              <p className="mt-0.5 text-[11px] text-muted">
                一荤一素，或者只来一道硬菜
              </p>
            </div>
            <div className="flex rounded-2xl border border-line bg-[#f3eadf] p-1">
              {[1, 2, 3].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCount(value)}
                  className={cn(
                    'flex h-9 w-10 items-center justify-center rounded-xl text-[13px] font-medium transition',
                    count === value
                      ? 'bg-paper text-ink shadow-sm'
                      : 'text-muted',
                  )}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExcludeRecent((value) => !value)}
            className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-[#fbf5ec] px-3.5 py-3 text-left"
          >
            <span
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-xl',
                excludeRecent
                  ? 'bg-sage-soft text-sage'
                  : 'bg-[#efe6da] text-muted',
              )}
            >
              {excludeRecent ? (
                <Check className="h-4 w-4" />
              ) : (
                <Ban className="h-4 w-4" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium text-ink">
                避开最近 3 天吃过的
              </span>
              <span className="mt-0.5 block text-[11px] text-muted">
                免得又摇到刚做过的那道
              </span>
            </span>
            <span
              className={cn(
                'relative h-6 w-11 rounded-full transition',
                excludeRecent ? 'bg-sage' : 'bg-[#d8c9b7]',
              )}
            >
              <span
                className={cn(
                  'absolute top-1 h-4 w-4 rounded-full bg-white transition-all',
                  excludeRecent ? 'left-6' : 'left-1',
                )}
              />
            </span>
          </button>

          <Button
            block
            size="lg"
            className="mt-4"
            loading={random.isPending}
            onClick={() => void roll()}
            icon={<Wand2 className="h-[18px] w-[18px]" />}
          >
            摇一摇
          </Button>
        </section>

        {results !== null && (
          <section className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-[16px] font-semibold text-ink">
                <Sparkles className="h-4 w-4 text-[#c26a3f]" />
                就吃这些吧
              </h2>
              <span className="text-[11px] text-muted">摇中 {results.length} 道</span>
            </div>

            {results.length > 0 ? (
              <>
                <div className="space-y-2.5">
                  {results.map((dish) => (
                    <div
                      key={dish.id}
                      className="animate-pop-in"
                    >
                      <DishCard dish={dish} variant="wide" />
                    </div>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <Button
                    variant="outline"
                    onClick={() => void roll()}
                    disabled={random.isPending}
                  >
                    再摇一次
                  </Button>
                  <Button
                    icon={<UtensilsCrossed className="h-4 w-4" />}
                    onClick={addAll}
                  >
                    就吃这些
                  </Button>
                </div>
              </>
            ) : (
              <EmptyState
                icon={Ban}
                title="这次没摇出合适的菜"
                description="试试放宽分类，或者关掉「避开最近 3 天」的选项。"
                action={
                  <Button variant="outline" onClick={() => void roll()}>
                    再摇一次
                  </Button>
                }
              />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
