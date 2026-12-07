import { useState } from 'react';
import {
  Archive,
  CalendarDays,
  Carrot,
  Check,
  ChefHat,
  Clock3,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  useArchiveDish,
  useCookDish,
  useDish,
  useRestoreDish,
} from '../api/hooks';
import { Button } from '../components/Button';
import { DishImage } from '../components/DishImage';
import { ErrorState } from '../components/ErrorState';
import { PageSpinner } from '../components/Loading';
import { Sheet } from '../components/Sheet';
import { Tag } from '../components/Chip';
import { useBasket } from '../lib/basket';
import {
  categoryLabel,
  diffDays,
  formatQuantity,
  lastCookedLabel,
  shortDate,
  todayIso,
} from '../lib/format';

export function DishDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dish = useDish(id);
  const basket = useBasket();
  const cookDish = useCookDish();
  const archiveDish = useArchiveDish();
  const restoreDish = useRestoreDish();
  const [moreOpen, setMoreOpen] = useState(false);

  if (dish.isPending) return <PageSpinner label="正在端上这道菜…" />;
  if (dish.isError || !dish.data) {
    return (
      <ErrorState
        error={dish.error}
        onRetry={() => void dish.refetch()}
        title="这道菜没找到"
      />
    );
  }

  const data = dish.data;
  const inBasket = basket.has(data.id);

  const handleAdd = () => {
    if (inBasket) {
      navigate('/order');
      return;
    }
    const result = basket.add({
      id: data.id,
      name: data.name,
      category: data.category,
      imagePath: data.imagePath,
    });
    if (result === 'added') {
      toast.success(`已把「${data.name}」放进点菜篮`, {
        action: { label: '去点菜', onClick: () => navigate('/order') },
      });
    }
    if (result === 'limit') toast('一次最多点 10 道菜');
  };

  const handleCook = async () => {
    try {
      await cookDish.mutateAsync(data.id);
      toast.success('记下了，今天家里的餐桌上多了这道菜');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '记录失败');
    }
  };

  const handleArchive = async () => {
    try {
      await archiveDish.mutateAsync(data.id);
      setMoreOpen(false);
      toast.success('已归档，之后可以在菜品详情里恢复');
      navigate('/dishes');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '归档失败');
    }
  };

  const handleRestore = async () => {
    try {
      await restoreDish.mutateAsync(data.id);
      setMoreOpen(false);
      toast.success('已经恢复到家里的菜单');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '恢复失败');
    }
  };

  return (
    <div className="animate-fade-up pb-8">
      <div className="relative">
        <DishImage
          category={data.category}
          name={data.name}
          imagePath={data.imagePath}
          className="h-[300px] w-full"
        />
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#2c2520]/35 to-transparent" />
        <div className="absolute left-4 top-4 flex gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="返回"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-ink shadow-sm backdrop-blur"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
        </div>
        <div className="absolute right-4 top-4 flex gap-2">
          <Link
            to={`/dishes/${data.id}/edit`}
            aria-label="编辑菜品"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-ink shadow-sm backdrop-blur transition active:scale-95"
          >
            <Pencil className="h-[18px] w-[18px]" />
          </Link>
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-label="更多操作"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-ink shadow-sm backdrop-blur transition active:scale-95"
          >
            <MoreHorizontal className="h-[19px] w-[19px]" />
          </button>
        </div>
        {data.archived && (
          <div className="absolute bottom-4 left-4 rounded-full bg-[#2c2520]/80 px-3 py-1.5 text-[11px] text-white/90 backdrop-blur">
            已归档 · 不在日常菜单里展示
          </div>
        )}
      </div>

      <div className="relative -mt-6 rounded-t-[30px] bg-cream px-5 pt-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 items-center rounded-full bg-brand-soft px-3 text-[11px] font-semibold text-brand-deep">
            {categoryLabel(data.category)}
          </span>
          {data.tags.map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
        </div>

        <h1 className="mt-3 text-[30px] font-semibold leading-tight tracking-tight text-ink">
          {data.name}
        </h1>
        <p className="mt-2 text-[12px] text-muted">
          由 {data.createdBy.nickname} 添加 · 最后更新{' '}
          {shortDate(data.updatedAt.slice(0, 10))}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-[#eadccb]/70 bg-paper px-3 py-3 text-center">
            <p className="text-[11px] text-muted">做过</p>
            <p className="mt-1 text-[20px] font-semibold text-ink">
              {data.cookedCount}
              <span className="ml-0.5 text-[12px] font-normal text-muted">
                次
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-[#eadccb]/70 bg-paper px-3 py-3 text-center">
            <p className="text-[11px] text-muted">上次吃</p>
            <p className="mt-1 text-[17px] font-semibold text-ink">
              {lastCookedLabel(data.daysSinceCooked, data.lastCookedOn)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#eadccb]/70 bg-paper px-3 py-3 text-center">
            <p className="text-[11px] text-muted">想念指数</p>
            <p className="mt-1 text-[17px] font-semibold text-[#b9774f]">
              {data.daysSinceCooked === null
                ? '新菜'
                : data.daysSinceCooked >= 30
                  ? '好久没吃'
                  : '常出现'}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          <Button
            block
            size="lg"
            disabled={data.archived}
            onClick={handleAdd}
            icon={
              inBasket ? (
                <Check className="h-[18px] w-[18px]" />
              ) : (
                <Plus className="h-[18px] w-[18px]" />
              )
            }
            variant={inBasket ? 'secondary' : 'primary'}
          >
            {inBasket ? '已在点菜篮 · 去看看' : '加入这顿点菜'}
          </Button>
          <Button
            block
            variant="outline"
            loading={cookDish.isPending}
            disabled={data.archived || data.cookedToday}
            onClick={handleCook}
            icon={<ChefHat className="h-[18px] w-[18px]" />}
          >
            {data.cookedToday ? '今天已经做过了' : '今天做了这道菜'}
          </Button>
        </div>

        {data.description && (
          <section className="mt-7">
            <h2 className="text-[15px] font-semibold text-ink">关于这道菜</h2>
            <p className="mt-2 whitespace-pre-wrap rounded-[20px] border border-[#eadccb]/70 bg-paper px-4 py-3.5 text-[13px] leading-[1.8] text-ink-soft">
              {data.description}
            </p>
          </section>
        )}

        <section className="mt-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
              <Carrot className="h-4 w-4 text-[#b57638]" />
              所需食材
            </h2>
            <Link
              to={`/dishes/${data.id}/edit`}
              className="text-[12px] text-muted hover:text-brand"
            >
              补充食材
            </Link>
          </div>
          {data.dishIngredients.length > 0 ? (
            <div className="mt-2 divide-y divide-[#efe3d5] overflow-hidden rounded-[20px] border border-[#eadccb]/70 bg-paper">
              {data.dishIngredients.map((row) => (
                <div
                  key={row.id}
                  className="flex items-center gap-3 px-4 py-3"
                >
                  <span className="min-w-0 flex-1 truncate text-[14px] text-ink">
                    {row.name}
                  </span>
                  {row.note && (
                    <span className="max-w-[90px] truncate text-[11px] text-muted">
                      {row.note}
                    </span>
                  )}
                  <span className="shrink-0 text-[12px] font-medium text-[#8a6a4f]">
                    {formatQuantity(row.quantity, row.unit)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 rounded-[20px] border border-dashed border-[#dfcfbc] px-4 py-4 text-[12px] text-muted">
              还没有记录食材。下次做的时候顺手补上，以后买菜就方便了。
            </p>
          )}
        </section>

        <section className="mt-7">
          <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
            <Clock3 className="h-4 w-4 text-[#b9774f]" />
            最近做过
          </h2>
          {data.recentCooks.length > 0 ? (
            <div className="mt-2 space-y-2">
              {data.recentCooks.map((record) => {
                const ago = diffDays(todayIso(), record.cookedOn);
                return (
                  <div
                    key={record.id}
                    className="flex items-center gap-3 rounded-[18px] border border-[#eadccb]/70 bg-paper px-4 py-3"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-apricot-soft text-[#b57638]">
                      <CalendarDays className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-ink">
                        {shortDate(record.cookedOn)}
                      </p>
                      <p className="text-[11px] text-muted">
                        {record.source === 'ORDER'
                          ? '点菜后上桌'
                          : '手动记录'}
                        · {record.createdBy.nickname}
                      </p>
                    </div>
                    <span className="text-[11px] text-muted">
                      {ago === 0 ? '今天' : `${ago} 天前`}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-2 rounded-[20px] border border-dashed border-[#dfcfbc] px-4 py-4 text-[12px] text-muted">
              还没有做过这道菜的记录。第一次做的时候点一下「今天做了」，它就会出现在回忆里。
            </p>
          )}
        </section>

      </div>

      <Sheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title="菜品操作"
        description={`「${data.name}」`}
      >
        <div className="space-y-2 pb-2">
          <Link
            to={`/dishes/${data.id}/edit`}
            onClick={() => setMoreOpen(false)}
            className="flex items-center gap-3 rounded-2xl border border-line bg-paper px-4 py-3.5 text-[14px] text-ink"
          >
            <Pencil className="h-4 w-4 text-muted" />
            编辑菜品
          </Link>
          {data.archived ? (
            <button
              type="button"
              onClick={handleRestore}
              disabled={restoreDish.isPending}
              className="flex w-full items-center gap-3 rounded-2xl border border-line bg-paper px-4 py-3.5 text-left text-[14px] text-ink disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4 text-sage" />
              恢复到家里的菜单
            </button>
          ) : (
            <button
              type="button"
              onClick={handleArchive}
              disabled={archiveDish.isPending}
              className="flex w-full items-center gap-3 rounded-2xl border border-line bg-paper px-4 py-3.5 text-left text-[14px] text-[#a65a45] disabled:opacity-50"
            >
              <Archive className="h-4 w-4" />
              归档这道菜
            </button>
          )}
          <p className="px-1 pt-1 text-[11px] leading-relaxed text-muted">
            归档不会删除历史记录；点了「今天做了这道菜」或订单上桌后，这道菜的回忆都会保留。
          </p>
        </div>
      </Sheet>
    </div>
  );
}
