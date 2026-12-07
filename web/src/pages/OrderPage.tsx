import { useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Plus,
  ShoppingBasket,
  Trash2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { MEAL_TYPES } from '@eatmenu/shared';
import { useCreateOrder } from '../api/hooks';
import { ApiError } from '../api/client';
import { Button } from '../components/Button';
import { DishImage } from '../components/DishImage';
import { EmptyState } from '../components/EmptyState';
import { FormField, textareaClass } from '../components/FormField';
import { PageHeader } from '../components/PageHeader';
import { Segmented } from '../components/Segmented';
import { Sheet } from '../components/Sheet';
import { useBasket } from '../lib/basket';
import { addDays, mealDateLabel, todayIso } from '../lib/format';
import { cn } from '../lib/cn';

type MealType = 'LUNCH' | 'DINNER';

export function OrderPage() {
  const navigate = useNavigate();
  const basket = useBasket();
  const createOrder = useCreateOrder();
  const today = todayIso();
  const [selectedDate, setSelectedDate] = useState(today);
  const [mealType, setMealType] = useState<MealType>('DINNER');
  const [note, setNote] = useState('');
  const [customOpen, setCustomOpen] = useState(false);
  const [customDate, setCustomDate] = useState(today);

  const quickDates = [today, addDays(today, 1), addDays(today, 2)];
  const isCustomDate = !quickDates.includes(selectedDate);

  const handleSubmit = async () => {
    if (basket.items.length === 0) {
      toast('先去菜单里挑一道菜吧');
      return;
    }

    try {
      await createOrder.mutateAsync({
        mealDate: selectedDate,
        mealType,
        note: note.trim() || undefined,
        items: basket.items.map((item) => ({
          dishId: item.dishId,
          note: item.note.trim() || undefined,
        })),
      });
      basket.clear();
      setNote('');
      toast.success('已经告诉家里这顿想吃什么了');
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
            description="去家里的菜单挑几道菜，选好这一天想吃什么，做饭的人就能看到。"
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
            <FormField label="哪一天吃">
              <div className="flex flex-wrap gap-2">
                {quickDates.map((date) => (
                  <button
                    key={date}
                    type="button"
                    onClick={() => setSelectedDate(date)}
                    className={cn(
                      'h-9 rounded-xl border px-3 text-[12px] font-medium transition',
                      selectedDate === date
                        ? 'border-brand bg-brand text-white'
                        : 'border-line bg-[#fdf8f0] text-muted hover:text-ink',
                    )}
                  >
                    {mealDateLabel(date, today)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setCustomDate(selectedDate);
                    setCustomOpen(true);
                  }}
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[12px] font-medium transition',
                    isCustomDate
                      ? 'border-brand bg-brand text-white'
                      : 'border-line bg-[#fdf8f0] text-muted hover:text-ink',
                  )}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  {isCustomDate ? mealDateLabel(selectedDate, today) : '更多日期'}
                </button>
              </div>
            </FormField>

            <div className="mt-4">
              <FormField label="哪一餐">
                <Segmented
                  value={mealType}
                  onChange={setMealType}
                  options={MEAL_TYPES.map((value) => ({
                    value: value as MealType,
                    label: value === 'LUNCH' ? '午餐' : '晚餐',
                  }))}
                />
              </FormField>
            </div>

            <div className="mt-4">
              <FormField label="给做饭的人留句话" hint="选填">
                <textarea
                  className={textareaClass}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="比如：明天想吃得清淡一点，或者家里没米了。"
                  maxLength={200}
                />
              </FormField>
            </div>
          </section>

          <div className="rounded-[22px] bg-[#2c2520] px-4 py-4 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-white/55">
                  {mealDateLabel(selectedDate, today)} ·{' '}
                  {mealType === 'LUNCH' ? '午餐' : '晚餐'}
                </p>
                <p className="mt-1 text-[16px] font-semibold">
                  {basket.count} 道菜
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-white/55">点菜人</p>
                <p className="mt-1 text-[13px]">等做饭的人接单</p>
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

      <Sheet
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        title="选择日期"
        description="最多可以提前 30 天安排这一顿。"
      >
        <div className="space-y-4 pb-2">
          <input
            type="date"
            value={customDate}
            min={today}
            max={addDays(today, 30)}
            onChange={(event) => setCustomDate(event.target.value)}
            className="h-12 w-full rounded-2xl border border-line bg-paper px-4 text-[15px] outline-none focus:border-brand/50"
          />
          <Button
            block
            disabled={!customDate}
            onClick={() => {
              if (customDate) setSelectedDate(customDate);
              setCustomOpen(false);
            }}
          >
            用这一天
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
