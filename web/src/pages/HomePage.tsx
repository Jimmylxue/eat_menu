import { useMemo } from 'react';
import {
  ArrowRight,
  ChefHat,
  Clock3,
  Copy,
  Flame,
  Plus,
  ShoppingBasket,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { HomeDto } from '@eatmenu/shared';
import { useHome, useMe } from '../api/hooks';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { DishCard } from '../components/DishCard';
import { DishImage } from '../components/DishImage';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { PageSpinner, SkeletonCard } from '../components/Loading';
import { useBasket } from '../lib/basket';
import { copyText } from '../lib/clipboard';
import { dateHeading, dayGreeting } from '../lib/format';

function pendingDishesOf(orders: HomeDto['pendingOrders']) {
  const dishes = new Map<
    string,
    {
      id: string;
      name: string;
      category: HomeDto['longTimeNoEat'][number]['category'];
      imagePath: string | null;
      requesters: string[];
    }
  >();
  for (const order of orders) {
    for (const item of order.items) {
      if (item.status !== 'PENDING') continue;
      const entry = dishes.get(item.dishId) ?? {
        id: item.dishId,
        name: item.dish.name,
        category: item.dish.category,
        imagePath: item.dish.imagePath,
        requesters: [],
      };
      if (!entry.requesters.includes(order.requester.nickname)) {
        entry.requesters.push(order.requester.nickname);
      }
      dishes.set(item.dishId, entry);
    }
  }
  return [...dishes.values()];
}

export function HomePage() {
  const navigate = useNavigate();
  const me = useMe();
  const home = useHome();
  const basket = useBasket();

  const pendingDishes = useMemo(
    () => (home.data ? pendingDishesOf(home.data.pendingOrders) : []),
    [home.data],
  );

  if (home.isPending) {
    return (
      <div className="space-y-4 px-5 pt-6">
        <SkeletonCard className="h-16" />
        <SkeletonCard className="h-40" />
        <SkeletonCard className="h-28" />
        <PageSpinner label="正在翻家里的菜单…" />
      </div>
    );
  }

  if (home.isError || !home.data) {
    return (
      <ErrorState
        error={home.error}
        onRetry={() => void home.refetch()}
        title="菜单没翻出来"
      />
    );
  }

  const data = home.data;
  const nickname = me.data?.user.nickname ?? '家人';
  const hasDishes = data.recentlyAdded.length > 0;

  return (
    <div className="animate-fade-up pb-6">
      <header className="flex items-start justify-between px-5 pt-6">
        <div>
          <p className="text-[12px] font-medium tracking-wide text-[#a4907d]">
            {dateHeading(data.today)}
          </p>
          <h1 className="mt-1.5 text-[25px] font-semibold tracking-tight text-ink">
            {dayGreeting()}，{nickname}
          </h1>
        </div>
        <Link to="/settings" aria-label="个人设置">
          {me.data?.user ? (
            <Avatar
              nickname={me.data.user.nickname}
              color={me.data.user.avatarColor}
              size="lg"
            />
          ) : (
            <div className="h-12 w-12 rounded-full bg-brand-soft" />
          )}
        </Link>
      </header>

      <section className="mx-5 mt-5">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#CE624B] via-[#C9553F] to-[#A83F2E] px-5 pb-5 pt-5 text-white shadow-[0_20px_44px_-24px_rgba(168,63,46,0.72)]">
          <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full border border-white/20" />
          <div className="pointer-events-none absolute -bottom-14 -right-4 h-32 w-32 rounded-full bg-white/10 blur-md" />
          <div className="pointer-events-none absolute right-10 top-9 text-[#f6c69d]">
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/70">
            今天想吃什么
          </p>
          <h2 className="mt-2 max-w-[250px] text-[23px] font-semibold leading-[1.28] tracking-tight text-balance">
            让家里的菜单，替你们做个决定
          </h2>
          <div className="mt-4 flex items-center gap-2.5">
            <Link
              to="/dishes"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-white px-4 text-[14px] font-semibold text-brand-deep shadow-sm transition active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              去点菜
              {basket.count > 0 && (
                <span className="rounded-full bg-brand-soft px-1.5 text-[11px] text-brand">
                  {basket.count}
                </span>
              )}
            </Link>
            <Link
              to="/random"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-white/25 bg-white/14 px-4 text-[14px] font-medium text-white backdrop-blur-sm transition active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" />
              摇一摇
            </Link>
          </div>
          <div className="mt-5 flex items-center gap-2 text-[12px] text-white/70">
            <Clock3 className="h-3.5 w-3.5" />
            把「好久没吃」的那道菜翻出来，就是今天的小惊喜
          </div>
        </div>
      </section>

      <section className="mt-7">
        <div className="mb-3 flex items-end justify-between px-5">
          <div>
            <h2 className="flex items-center gap-1.5 text-[18px] font-semibold tracking-tight text-ink">
              <ChefHat className="h-4 w-4 text-[#c26a3f]" />
              大家想吃的菜
            </h2>
            <p className="mt-0.5 text-[12px] text-muted">
              点好的菜都在这里，做饭的人挑着做
            </p>
          </div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-0.5 text-[12px] font-medium text-muted transition hover:text-brand"
          >
            全部订单
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {pendingDishes.length > 0 ? (
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-5 pb-1">
            {pendingDishes.map((dish) => (
              <div key={dish.id} className="w-[148px] shrink-0">
                <Link
                  to={`/dishes/${dish.id}`}
                  className="block overflow-hidden rounded-[20px] border border-[#eadccb]/70 bg-paper shadow-[0_8px_20px_-14px_rgba(70,45,28,0.4)] transition active:scale-[0.98]"
                >
                  <DishImage
                    category={dish.category}
                    name={dish.name}
                    imagePath={dish.imagePath}
                    className="aspect-[5/4] w-full"
                  />
                  <div className="px-3 pb-3 pt-2">
                    <p className="truncate text-[14px] font-semibold text-ink">
                      {dish.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-muted">
                      {dish.requesters.join('、')} 点的
                    </p>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-5">
            <Link to="/dishes" className="block">
              <div className="flex items-center gap-3 rounded-[22px] border border-dashed border-[#dfcfbc] bg-white/45 px-4 py-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-apricot-soft text-[#b57638]">
                  <ChefHat className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-ink">
                    还没有人点菜
                  </p>
                  <p className="text-[12px] text-muted">
                    去菜单里挑一道，让做饭的人心里有数
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted" />
              </div>
            </Link>
          </div>
        )}
      </section>

      <section className="mt-4 px-5">
        <Link to="/shopping" className="block">
          <div className="flex items-center gap-3 rounded-[22px] border border-[#eadccb]/80 bg-paper px-4 py-3.5 shadow-[0_8px_22px_-20px_rgba(70,45,28,0.5)] transition active:scale-[0.99]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-apricot-soft text-[#b57638]">
              <ShoppingBasket className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-ink">
                买菜清单
                {data.shoppingItems.length > 0 &&
                  ` · ${data.shoppingItems.length} 样待买`}
              </p>
              <p className="mt-0.5 truncate text-[12px] text-muted">
                {data.shoppingItems.length > 0
                  ? `${data.shoppingItems
                      .slice(0, 4)
                      .map((item) => item.name)
                      .join('、')}${
                      data.shoppingItems.length > 4 ? ' 等' : ''
                    }，买完记得结单`
                  : '这趟还没有要买的菜，去挑点家里缺的'}
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
          </div>
        </Link>
      </section>

      {!hasDishes && (
        <section className="mt-7 px-5">
          <EmptyState
            icon={ChefHat}
            title="家里的菜谱还是空的"
            description="先把家人会做的菜记下来，哪怕只有三四道，之后想起来再慢慢补。"
            action={
              <Button
                icon={<Plus className="h-4 w-4" />}
                onClick={() => navigate('/dishes/new')}
              >
                添加第一道菜
              </Button>
            }
          />
        </section>
      )}

      {data.longTimeNoEat.length > 0 && (
        <section className="mt-7">
          <div className="mb-3 flex items-end justify-between px-5">
            <div>
              <h2 className="flex items-center gap-1.5 text-[18px] font-semibold tracking-tight text-ink">
                <Clock3 className="h-4 w-4 text-[#b9774f]" />
                好久没吃
              </h2>
              <p className="mt-0.5 text-[12px] text-muted">
                原来家里还有这些菜
              </p>
            </div>
            <Link
              to="/dishes?sort=OLDEST_COOKED"
              className="inline-flex items-center gap-0.5 text-[12px] text-muted hover:text-brand"
            >
              去菜单看看
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-5 pb-1">
            {data.longTimeNoEat.map((dish) => (
              <DishCard key={dish.id} dish={dish} variant="compact" />
            ))}
          </div>
        </section>
      )}

      {data.memberCount <= 1 && (
        <section className="mt-7 px-5">
          <div className="relative overflow-hidden rounded-[24px] border border-[#dfe7d5] bg-sage-soft px-4 py-4">
            <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/40" />
            <div className="relative flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/75 text-sage">
                <UsersRound className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-[#3f5a44]">
                  把家人拉进来一起用
                </p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#5d7560]">
                  一个人记菜单容易忘，大家一起补才有意思。
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <span className="rounded-xl bg-white/80 px-3 py-1.5 font-mono text-[14px] font-semibold tracking-[0.18em] text-[#3f5a44]">
                    {data.inviteCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(data.inviteCode)}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/60 text-sage transition hover:bg-white"
                    aria-label="复制邀请码"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {data.recentlyAdded.length > 0 && (
        <section className="mt-7">
          <div className="mb-3 flex items-end justify-between px-5">
            <div>
              <h2 className="text-[18px] font-semibold tracking-tight text-ink">
                最近添的菜
              </h2>
              <p className="mt-0.5 text-[12px] text-muted">
                家里菜单正在慢慢变长
              </p>
            </div>
            <Link
              to="/dishes"
              className="inline-flex items-center gap-0.5 text-[12px] text-muted hover:text-brand"
            >
              全部菜品
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-5 pb-1">
            {data.recentlyAdded.map((dish) => (
              <DishCard key={dish.id} dish={dish} variant="compact" />
            ))}
          </div>
        </section>
      )}

      {data.mostCookedThisMonth.length > 0 && (
        <section className="mt-7 px-5">
          <div className="mb-3 flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-[#c26a3f]" />
            <h2 className="text-[18px] font-semibold tracking-tight text-ink">
              这个月最常做
            </h2>
          </div>
          <div className="divide-y divide-[#efe3d5] overflow-hidden rounded-[22px] border border-[#eadccb]/75 bg-paper">
            {data.mostCookedThisMonth.map((item, index) => (
              <Link
                key={item.dish.id}
                to={`/dishes/${item.dish.id}`}
                className="flex items-center gap-3 px-4 py-3 transition hover:bg-[#fdf7ef]"
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-semibold ${
                    index === 0
                      ? 'bg-brand-soft text-brand-deep'
                      : 'bg-[#f5eee3] text-muted'
                  }`}
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink">
                  {item.dish.name}
                </span>
                <span className="text-[12px] text-muted">
                  做了 {item.count} 次
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 px-5 text-center text-[11px] text-[#b5a493]">
        家味 · 把家里的味道记下来
      </div>
    </div>
  );
}
