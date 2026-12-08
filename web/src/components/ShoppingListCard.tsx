import { useState } from 'react';
import { Check, ShoppingBasket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import type { ShoppingItemDto, ShoppingListDto } from '@eatmenu/shared';
import { useCompleteShopping, useMarkShoppingBought } from '../api/hooks';
import { ApiError } from '../api/client';
import { Button } from './Button';
import { Sheet } from './Sheet';

export function ShoppingListCard({
  list,
  showLibraryLink = false,
}: {
  list: ShoppingListDto;
  showLibraryLink?: boolean;
}) {
  const markBought = useMarkShoppingBought();
  const completeShopping = useCompleteShopping();
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [completeOpen, setCompleteOpen] = useState(false);

  const pendingItems = list.items.filter((item) => item.status === 'PENDING');
  const boughtItems = list.items.filter((item) => item.status === 'BOUGHT');

  const handleBought = async (item: ShoppingItemDto) => {
    setBusyItemId(item.id);
    try {
      const updated = await markBought.mutateAsync(item.id);
      const pendingLeft = updated.items.filter(
        (row) => row.status === 'PENDING',
      ).length;
      toast.success(
        pendingLeft === 0
          ? '都买到了，记得点「这趟买完了」结单'
          : '买到了，清单又少一样',
      );
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '操作失败，请稍后再试',
      );
    } finally {
      setBusyItemId(null);
    }
  };

  const handleComplete = async () => {
    setCompleteOpen(false);
    try {
      await completeShopping.mutateAsync();
      toast.success('这趟买菜已结单，记进买菜记录了');
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '操作失败，请稍后再试',
      );
    }
  };

  return (
    <>
      <div className="overflow-hidden rounded-[22px] border border-[#e9c9b8] bg-[#fdf1e5]">
        <div className="flex items-center gap-2 px-4 pb-1.5 pt-3">
          <ShoppingBasket className="h-4 w-4 text-[#b57638]" />
          <p className="text-[13px] font-semibold text-[#8a5a30]">
            去买菜
          </p>
          <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-medium text-[#a06a38]">
            {pendingItems.length > 0
              ? `${pendingItems.length} 样待买`
              : '都买到了'}
          </span>
          <span className="ml-auto text-[10.5px] text-[#b5895f]">
            买到了就点一下
          </span>
        </div>
        <div className="divide-y divide-[#f0dcc8]">
          {pendingItems.map((item) => (
            <div key={item.id} className="flex items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <span className="text-[13.5px] font-medium text-ink">
                  {item.name}
                </span>
                {item.buyNote && (
                  <span className="ml-2 text-[11px] text-[#a06a38]">
                    {item.buyNote}
                  </span>
                )}
                <span className="ml-2 text-[10.5px] text-[#b5895f]">
                  {item.addedBy.nickname} 加的
                </span>
              </div>
              <button
                type="button"
                disabled={busyItemId !== null}
                onClick={() => void handleBought(item)}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-white/80 px-3 text-[11.5px] font-medium text-[#8a5a30] transition active:scale-95 disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" />
                买到了
              </button>
            </div>
          ))}
          {boughtItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 px-4 py-2.5 opacity-70"
            >
              <div className="min-w-0 flex-1">
                <span className="text-[13.5px] font-medium text-muted line-through">
                  {item.name}
                </span>
                {item.buyNote && (
                  <span className="ml-2 text-[11px] text-[#b5895f] line-through">
                    {item.buyNote}
                  </span>
                )}
              </div>
              <span className="text-[10.5px] text-[#69806b]">
                {item.boughtBy?.nickname ?? ''} 买到了
              </span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 px-4 pb-3 pt-1.5">
          {showLibraryLink && (
            <Link
              to="/ingredients"
              className="flex h-9 flex-1 items-center justify-center rounded-xl bg-white/60 text-[12.5px] font-medium text-[#a06a38] transition hover:bg-white/90 active:scale-[0.99]"
            >
              去食材库加几样
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              if (pendingItems.length > 0) {
                setCompleteOpen(true);
              } else {
                void handleComplete();
              }
            }}
            disabled={completeShopping.isPending}
            className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/80 text-[12.5px] font-medium text-[#8a5a30] transition hover:bg-white active:scale-[0.99] disabled:opacity-60"
          >
            这趟买完了
          </button>
        </div>
      </div>

      <Sheet
        open={completeOpen}
        onClose={() => setCompleteOpen(false)}
        title="这趟就买到这里？"
        description={
          pendingItems.length > 0
            ? `还有 ${pendingItems.length} 样没买（${pendingItems
                .map((item) => item.name)
                .join('、')}），结单后会记成「没买」。`
            : '都买齐了，确认结单归档。'
        }
      >
        <div className="space-y-2 pb-2">
          <Button
            block
            loading={completeShopping.isPending}
            onClick={() => void handleComplete()}
          >
            确认结单
          </Button>
          <Button block variant="ghost" onClick={() => setCompleteOpen(false)}>
            再买买
          </Button>
        </div>
      </Sheet>
    </>
  );
}
