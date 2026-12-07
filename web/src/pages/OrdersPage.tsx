import { useState } from 'react';
import {
  Check,
  ClipboardList,
  Clock3,
  UtensilsCrossed,
} from 'lucide-react';
import { toast } from 'sonner';
import { ORDER_STATUS_LABELS, type OrderDto } from '@eatmenu/shared';
import { useOrders, useUpdateOrderStatus } from '../api/hooks';
import { ApiError } from '../api/client';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { SkeletonCard } from '../components/Loading';
import { Segmented } from '../components/Segmented';
import { Sheet } from '../components/Sheet';
import { mealDateLabel, shortDate, todayIso } from '../lib/format';
import { cn } from '../lib/cn';

type Tab = 'upcoming' | 'history';

function groupByDate(orders: OrderDto[], descending: boolean) {
  const groups = new Map<string, OrderDto[]>();
  for (const order of orders) {
    const current = groups.get(order.mealDate) ?? [];
    current.push(order);
    groups.set(order.mealDate, current);
  }
  return [...groups.entries()].sort(([a], [b]) =>
    descending ? b.localeCompare(a) : a.localeCompare(b),
  );
}

function OrderCard({
  order,
  history,
  onCook,
  onCancel,
  busy,
}: {
  order: OrderDto;
  history: boolean;
  onCook: () => void;
  onCancel: () => void;
  busy: boolean;
}) {
  return (
    <div className="rounded-[22px] border border-[#eadccb]/75 bg-paper p-4 shadow-[0_8px_22px_-20px_rgba(70,45,28,0.45)]">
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
              · {order.mealType === 'LUNCH' ? '午餐' : '晚餐'}
            </span>
          </p>
          <p className="text-[10.5px] text-muted">
            {order.items.length} 道菜 ·{' '}
            {history
              ? ORDER_STATUS_LABELS[order.status]
              : shortDate(order.mealDate)}
          </p>
        </div>
        {history && (
          <span
            className={cn(
              'rounded-full px-2.5 py-1 text-[10.5px] font-medium',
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
            className="flex items-start gap-2 rounded-xl bg-[#fbf5ec] px-3 py-2"
          >
            <UtensilsCrossed className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b57638]" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-ink">
                {item.dish.name}
              </p>
              {item.note && (
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                  {item.note}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {order.note && (
        <div className="mt-2.5 rounded-xl border border-dashed border-[#dfcfbc] px-3 py-2 text-[11.5px] leading-relaxed text-[#806f60]">
          “{order.note}”
        </div>
      )}

      {!history && (
        <div className="mt-3 flex items-center gap-2">
          <Button
            size="sm"
            className="flex-1"
            loading={busy}
            onClick={onCook}
            icon={<Check className="h-3.5 w-3.5" />}
          >
            已上桌
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onCancel}
            disabled={busy}
          >
            取消
          </Button>
        </div>
      )}
    </div>
  );
}

export function OrdersPage() {
  const [tab, setTab] = useState<Tab>('upcoming');
  const orders = useOrders({
    scope: tab,
    limit: tab === 'history' ? 50 : undefined,
  });
  const updateStatus = useUpdateOrderStatus();
  const [cancelTarget, setCancelTarget] = useState<OrderDto | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleCook = async (order: OrderDto) => {
    setBusyId(order.id);
    try {
      await updateStatus.mutateAsync({ id: order.id, status: 'COOKED' });
      toast.success('已标记上桌，这道菜也记进了家里的回忆');
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '操作失败，请稍后再试',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    const id = cancelTarget.id;
    setCancelTarget(null);
    setBusyId(id);
    try {
      await updateStatus.mutateAsync({ id, status: 'CANCELLED' });
      toast.success('这个点菜已经取消了');
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '操作失败，请稍后再试',
      );
    } finally {
      setBusyId(null);
    }
  };

  const groups = orders.data
    ? groupByDate(orders.data, tab === 'history')
    : [];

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
          做饭的人看一眼，就知道这顿要准备什么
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
              description="上桌或取消的订单会留在这里，方便回想这个月都吃了些什么。"
            />
          )}
        </div>
      )}

      {groups.length > 0 && (
        <div className="mt-4 space-y-5 px-5">
          {groups.map(([date, dateOrders]) => (
            <section key={date}>
              <div className="mb-2 flex items-center gap-2">
                <span className="rounded-full bg-[#f0e6d9] px-2.5 py-1 text-[11px] font-semibold text-[#806f60]">
                  {mealDateLabel(date)}
                </span>
                <span className="text-[11px] text-muted">
                  {shortDate(date)}
                </span>
                {tab === 'upcoming' && date < todayIso() && (
                  <span className="text-[10.5px] text-brand">已过期</span>
                )}
              </div>
              <div className="space-y-2.5">
                {dateOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    history={tab === 'history'}
                    busy={busyId === order.id}
                    onCook={() => void handleCook(order)}
                    onCancel={() => setCancelTarget(order)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Sheet
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        title="取消这顿点菜？"
        description={
          cancelTarget
            ? `${cancelTarget.requester.nickname} 点的 ${cancelTarget.items.length} 道菜会从待做列表里移除。`
            : undefined
        }
      >
        <div className="space-y-2 pb-2">
          <Button
            block
            variant="danger"
            loading={busyId !== null}
            onClick={() => void handleCancel()}
          >
            取消这顿点菜
          </Button>
          <Button block variant="ghost" onClick={() => setCancelTarget(null)}>
            先不取消
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
