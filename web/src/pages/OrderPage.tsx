import { useState } from 'react';
import { ArrowRight, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useCreateOrder } from '../api/hooks';
import { ApiError } from '../api/client';
import { Button } from '../components/Button';
import { DishImage } from '../components/DishImage';
import { EmptyState } from '../components/EmptyState';
import { FormField, textareaClass } from '../components/FormField';
import { PageHeader } from '../components/PageHeader';
import { useBasket } from '../lib/basket';

export function OrderPage() {
  const navigate = useNavigate();
  const basket = useBasket();
  const createOrder = useCreateOrder();
  const [note, setNote] = useState('');

  const handleSubmit = async () => {
    if (basket.items.length === 0) {
      toast('先去菜单里挑一道菜吧');
      return;
    }

    try {
      await createOrder.mutateAsync({
        note: note.trim() || undefined,
        items: basket.items.map((item) => ({
          dishId: item.dishId,
          note: item.note.trim() || undefined,
        })),
      });
      basket.clear();
      setNote('');
      toast.success('已经告诉做饭的人了');
      navigate('/orders');
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '点菜失败，请稍后再试',
      );
    }
  };

  return (
    <div className="animate-fade-up pb-8">
      <PageHeader
        title="点菜篮"
        subtitle={
          basket.count > 0
            ? `已经挑好 ${basket.count} 道菜`
            : '把想吃的菜先放进来'
        }
        backTo="/dishes"
        action={
          basket.count > 0 ? (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('清空点菜篮里的菜吗？')) {
                  basket.clear();
                  toast('点菜篮已经清空');
                }
              }}
              aria-label="清空点菜篮"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/65 text-[#a65a45]"
            >
              <Trash2 className="h-[18px] w-[18px]" />
            </button>
          ) : null
        }
      />

      {basket.count === 0 ? (
        <div className="px-5 pt-4">
          <EmptyState
            icon={ShoppingBasket}
            title="点菜篮还是空的"
            description="去家里的菜单挑几道菜，放进来做饭的人就能看到。"
            action={
              <Link
                to="/dishes"
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-brand px-4 text-[15px] font-medium text-white shadow-[0_10px_24px_-10px_rgba(201,85,63,0.65)]"
              >
                <Plus className="h-4 w-4" />
                去挑几道菜
              </Link>
            }
          />
        </div>
      ) : (
        <div className="space-y-6 px-5 pt-4">
          <section>
            <div className="space-y-2.5">
              {basket.items.map((item) => (
                <div
                  key={item.dishId}
                  className="rounded-[22px] border border-[#eadccb]/70 bg-paper p-3 shadow-[0_8px_20px_-20px_rgba(70,45,28,0.5)]"
                >
                  <div className="flex items-center gap-3">
                    <DishImage
                      category={item.category}
                      name={item.name}
                      imagePath={item.imagePath}
                      className="h-16 w-16 shrink-0 rounded-2xl"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-ink">
                        {item.name}
                      </p>
                      <Link
                        to={`/dishes/${item.dishId}`}
                        className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] text-muted hover:text-brand"
                      >
                        看看这道菜
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() => basket.remove(item.dishId)}
                      aria-label={`移除${item.name}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#b07d6a] hover:bg-brand-soft"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <input
                    value={item.note}
                    onChange={(event) =>
                      basket.updateNote(item.dishId, event.target.value)
                    }
                    placeholder="这道菜有什么要求？比如少辣、多放汤"
                    className="mt-2.5 h-9 w-full rounded-xl border border-line bg-[#fdf8f0] px-3 text-[13px] outline-none placeholder:text-[#b5a696] focus:border-brand/50"
                    maxLength={120}
                  />
                </div>
              ))}
            </div>
            <Link
              to="/dishes"
              className="mt-3 flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#dfcfbc] text-[13px] font-medium text-muted transition hover:border-brand/40 hover:text-ink"
            >
              <Plus className="h-4 w-4" />
              继续选菜
            </Link>
          </section>

          <section className="rounded-[24px] border border-[#eadccb]/70 bg-paper p-4">
            <FormField label="给做饭的人留句话" hint="选填">
              <textarea
                className={textareaClass}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="比如：想吃清淡一点，或者家里没米了。"
                maxLength={200}
              />
            </FormField>
          </section>

          <div className="rounded-[22px] bg-[#2c2520] px-4 py-4 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-white/55">已经挑好</p>
                <p className="mt-1 text-[16px] font-semibold">
                  {basket.count} 道菜
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-white/55">点菜人</p>
                <p className="mt-1 text-[13px]">等做饭的人挑着做</p>
              </div>
            </div>
            <Button
              block
              size="lg"
              className="mt-4 bg-white text-ink shadow-none hover:bg-white/90"
              loading={createOrder.isPending}
              onClick={handleSubmit}
            >
              就点这些
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
