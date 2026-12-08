import { ClipboardList, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { PageHeader } from '../components/PageHeader';
import { PageSpinner } from '../components/Loading';
import { ShoppingListCard } from '../components/ShoppingListCard';
import { useShoppingCurrent, useShoppingHistory } from '../api/hooks';
import { cn } from '../lib/cn';
import { dateInZone, mealDateLabel } from '../lib/format';

export function ShoppingPage() {
  const current = useShoppingCurrent();
  const history = useShoppingHistory(true);

  return (
    <div className="animate-fade-up pb-8">
      <PageHeader
        title="买菜单"
        subtitle="这一趟要买的菜都在这，买完记得结单"
        backTo="/"
      />

      {current.isPending && <PageSpinner label="正在打开买菜单…" />}

      {current.isError && (
        <ErrorState
          error={current.error}
          onRetry={() => void current.refetch()}
          title="买菜单没打开"
        />
      )}

      {current.data && (
        <div className="px-5 pt-4">
          <ShoppingListCard list={current.data} showLibraryLink />
        </div>
      )}

      {current.data === null && !current.isPending && (
        <div className="px-5 pt-4">
          <EmptyState
            icon={ClipboardList}
            title="这趟还没有要买的菜"
            description="去食材库把要买的东西加进来，买菜的人就能照着单子买。"
            action={
              <Link
                to="/ingredients"
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-brand px-4 text-[15px] font-medium text-white shadow-[0_10px_24px_-10px_rgba(201,85,63,0.65)]"
              >
                <Plus className="h-4 w-4" />
                去食材库挑食材
              </Link>
            }
          />
        </div>
      )}

      {history.data && history.data.length > 0 && (
        <section className="mt-7 px-5">
          <h2 className="mb-3 flex items-center gap-1.5 text-[18px] font-semibold tracking-tight text-ink">
            <ClipboardList className="h-4 w-4 text-[#b9774f]" />
            买菜记录
          </h2>
          <div className="space-y-2.5">
            {history.data.map((order) => {
              const boughtCount = order.items.filter(
                (item) => item.status === 'BOUGHT',
              ).length;
              const missedCount = order.items.length - boughtCount;
              return (
                <div
                  key={order.id}
                  className="overflow-hidden rounded-[22px] border border-[#eadccb]/75 bg-paper shadow-[0_8px_22px_-20px_rgba(70,45,28,0.45)]"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#efe3d5] px-4 py-2.5">
                    <p className="text-[12.5px] font-semibold text-ink">
                      {mealDateLabel(
                        dateInZone(
                          new Date(order.completedAt ?? order.createdAt),
                        ),
                      )}
                      ·{' '}
                      {order.completedBy?.nickname ??
                        order.createdBy.nickname}{' '}
                      结单
                    </p>
                    <p className="text-[10.5px] text-muted">
                      买到 {boughtCount} 样
                      {missedCount > 0 ? ` · 没买 ${missedCount} 样` : ''}
                    </p>
                  </div>
                  <div className="space-y-1 px-4 py-2.5">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <p
                          className={cn(
                            'min-w-0 truncate text-[12.5px]',
                            item.status === 'BOUGHT'
                              ? 'text-ink-soft'
                              : 'text-muted line-through',
                          )}
                        >
                          {item.name}
                          {item.buyNote && (
                            <span className="ml-1.5 text-[10.5px] text-muted">
                              {item.buyNote}
                            </span>
                          )}
                        </p>
                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium',
                            item.status === 'BOUGHT'
                              ? 'bg-sage-soft text-sage'
                              : 'bg-[#f1e8dd] text-muted',
                          )}
                        >
                          {item.status === 'BOUGHT' ? '买了' : '没买'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
