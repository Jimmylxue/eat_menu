import { useState } from 'react';
import {
  Check,
  ClipboardList,
  Clock3,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  ORDER_ITEM_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  type OrderDto,
} from '@eatmenu/shared';
import { useOrders, useUpdateOrderItemStatus } from '../api/hooks';
import { ApiError } from '../api/client';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { SkeletonCard } from '../components/Loading';
import { Segmented } from '../components/Segmented';
import { Sheet } from '../components/Sheet';
import { dateInZone, mealDateLabel } from '../lib/format';
import { cn } from '../lib/cn';

type Tab = 'upcoming' | 'history';

function orderTimeLabel(order: OrderDto): string {
  return `${mealDateLabel(dateInZone(new Date(order.createdAt)))}点的`;
}

function OrderHeader({ order }: { order: OrderDto }) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar
        nickname={order.requester.nickname}
        color={order.requester.avatarColor}
        size="sm"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-ink">
          {order.requester.nickname}
          <span className="ml-1.5 text-[11px] font-normal text-muted">
            · 点了 {order.items.length} 道菜
          </span>
        </p>
        <p className="text-[10.5px] text-muted">{orderTimeLabel(order)}</p>
      </div>
    </div>
  );
}

export function OrdersPage() {
  const [tab, setTab] = useState<Tab>('upcoming');
  const orders = useOrders({
    scope: tab,
    limit: tab === 'history' ? 50 : undefined,
  });
  const updateItemStatus = useUpdateOrderItemStatus();
  const [dropTarget, setDropTarget] = useState<
    { itemId: string; dishName: string } | null
  >(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  const handleCook = async (itemId: string) => {
    setBusyItemId(itemId);
    try {
      await updateItemStatus.mutateAsync({ itemId, status: 'COOKED' });
      toast.success('记下了，这道菜进了家里的回忆');
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '操作失败，请稍后再试',
      );
    } finally {
      setBusyItemId(null);
    }
  };

  const handleDrop = async () => {
    if (!dropTarget) return;
    const { itemId } = dropTarget;
    setDropTarget(null);
    setBusyItemId(itemId);
    try {
      await updateItemStatus.mutateAsync({ itemId, status: 'CANCELLED' });
      toast.success('这道菜这次不做了');
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '操作失败，请稍后再试',
      );
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <div className="animate-fade-up pb-8">
      <header className="px-5 pt-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#b28a6e]">
          家里的餐桌
        </p>
        <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-ink">
          点菜记录
        </h1>
        <p className="mt-1 text-[12px] text-muted">
          家人点的菜都在这里，做饭的人挑着做
        </p>
      </header>

      <div className="px-5 pt-5">
        <Segmented
          value={tab}
          onChange={(value) => setTab(value)}
          options={[
            { value: 'upcoming', label: '待做' },
            { value: 'history', label: '历史' },
          ]}
        />
      </div>

      {orders.isPending && (
        <div className="mt-4 space-y-2.5 px-5">
          <SkeletonCard className="h-32" />
          <SkeletonCard className="h-32" />
          <SkeletonCard className="h-32" />
        </div>
      )}

      {orders.isError && (
        <ErrorState
          error={orders.error}
          onRetry={() => void orders.refetch()}
          title="订单没取回来"
        />
      )}

      {orders.data && orders.data.length === 0 && (
        <div className="px-5 pt-5">
          {tab === 'upcoming' ? (
            <EmptyState
              icon={ClipboardList}
              title="还没有待做的点菜"
              description="家人点好菜后，这里会显示菜名和备注。做饭前打开看一眼就够了。"
            />
          ) : (
            <EmptyState
              icon={Clock3}
              title="还没有历史记录"
              description="做了或没做的菜会留在这里，方便回想最近都吃了些什么。"
            />
          )}
        </div>
      )}

      {orders.data && orders.data.length > 0 && (
        <div className="mt-4 space-y-2.5 px-5">
          {orders.data.map((order) => {
            const pending = tab === 'upcoming';
            return (
              <div
                key={order.id}
                className="rounded-[22px] border border-[#eadccb]/75 bg-paper p-4 shadow-[0_8px_22px_-20px_rgba(70,45,28,0.45)]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="min-w-0 flex-1">
                    <OrderHeader order={order} />
                  </div>
                  {!pending && (
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-medium',
                        order.status === 'COOKED'
                          ? 'bg-sage-soft text-sage'
                          : 'bg-[#f1e8dd] text-muted',
                      )}
                    >
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-1.5">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#fbf5ec] px-3 py-2"
                    >
                      <div className="flex items-start gap-2">
                        <UtensilsCrossed
                          className={cn(
                            'mt-0.5 h-3.5 w-3.5 shrink-0',
                            item.status === 'COOKED'
                              ? 'text-sage'
                              : 'text-[#b57638]',
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              'text-[13px] font-medium',
                              item.status === 'CANCELLED'
                                ? 'text-muted line-through'
                                : 'text-ink',
                            )}
                          >
                            {item.dish.name}
                          </p>
                          {item.note && (
                            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                              {item.note}
                            </p>
                          )}
                        </div>
                        {!pending && (
                          <span
                            className={cn(
                              'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium',
                              item.status === 'COOKED'
                                ? 'bg-sage-soft text-sage'
                                : item.status === 'CANCELLED'
                                  ? 'bg-[#f1e8dd] text-muted'
                                  : 'bg-[#f5eee3] text-muted',
                            )}
                          >
                            {ORDER_ITEM_STATUS_LABELS[item.status]}
                          </span>
                        )}
                      </div>
                      {pending && item.status === 'PENDING' && (
                        <div className="mt-2 flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busyItemId !== null}
                            onClick={() =>
                              setDropTarget({
                                itemId: item.id,
                                dishName: item.dish.name,
                              })
                            }
                            icon={<X className="h-3.5 w-3.5" />}
                          >
                            不要了
                          </Button>
                          <Button
                            size="sm"
                            loading={busyItemId === item.id}
                            disabled={busyItemId !== null}
                            onClick={() => void handleCook(item.id)}
                            icon={<Check className="h-3.5 w-3.5" />}
                          >
                            做了
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {order.note && (
                  <div className="mt-2.5 rounded-xl border border-dashed border-[#dfcfbc] px-3 py-2 text-[11.5px] leading-relaxed text-[#806f60]">
                    “{order.note}”
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Sheet
        open={!!dropTarget}
        onClose={() => setDropTarget(null)}
        title="这道菜不做了吗？"
        description={
          dropTarget
            ? `「${dropTarget.dishName}」会从待做里移除，不计入家里的回忆。`
            : undefined
        }
      >
        <div className="space-y-2 pb-2">
          <Button
            block
            variant="danger"
            loading={busyItemId !== null}
            onClick={() => void handleDrop()}
          >
            不做了
          </Button>
          <Button block variant="ghost" onClick={() => setDropTarget(null)}>
            再想想
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
