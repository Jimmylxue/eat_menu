import { Check, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import type { DishDto } from '@eatmenu/shared';
import { useBasket } from '../lib/basket';
import { categoryLabel, cookedAgoLabel } from '../lib/format';
import { cn } from '../lib/cn';
import { DishImage } from './DishImage';

interface DishCardProps {
  dish: DishDto;
  variant?: 'grid' | 'compact' | 'wide';
  className?: string;
}

export function DishCard({
  dish,
  variant = 'grid',
  className,
}: DishCardProps) {
  const basket = useBasket();
  const inBasket = basket.has(dish.id);

  const handleAdd = () => {
    if (inBasket) {
      toast('这道菜已经在点菜篮里了');
      return;
    }
    const result = basket.add({
      id: dish.id,
      name: dish.name,
      category: dish.category,
      imagePath: dish.imagePath,
    });
    if (result === 'added') toast.success(`已把「${dish.name}」放进点菜篮`);
    if (result === 'limit') toast('一次最多点 10 道菜');
  };

  if (variant === 'compact') {
    return (
      <div className={cn('relative w-[148px] shrink-0', className)}>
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
              {cookedAgoLabel(dish.daysSinceCooked, dish.lastCookedOn)}
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={handleAdd}
          aria-label={inBasket ? '已在点菜篮' : `点${dish.name}`}
          className={cn(
            'absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full shadow-md backdrop-blur transition active:scale-95',
            inBasket
              ? 'bg-sage text-white'
              : 'bg-white/90 text-brand',
          )}
        >
          {inBasket ? (
            <Check className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
        </button>
      </div>
    );
  }

  if (variant === 'wide') {
    return (
      <div
        className={cn(
          'relative flex items-center gap-3 rounded-[22px] border border-[#eadccb]/70 bg-paper p-3 pr-14 shadow-[0_8px_20px_-16px_rgba(70,45,28,0.45)]',
          className,
        )}
      >
        <Link to={`/dishes/${dish.id}`} className="flex min-w-0 flex-1 items-center gap-3">
          <DishImage
            category={dish.category}
            name={dish.name}
            imagePath={dish.imagePath}
            className="h-[72px] w-[72px] shrink-0 rounded-2xl"
          />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-ink">
              {dish.name}
            </p>
            <p className="mt-1 text-[12px] text-muted">
              {categoryLabel(dish.category)} ·{' '}
              {cookedAgoLabel(dish.daysSinceCooked, dish.lastCookedOn)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#aa9989]">
              由 {dish.createdBy.nickname} 添加
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={handleAdd}
          aria-label={inBasket ? '已在点菜篮' : `点${dish.name}`}
          className={cn(
            'absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full shadow-sm transition active:scale-95',
            inBasket ? 'bg-sage text-white' : 'bg-brand-soft text-brand',
          )}
        >
          {inBasket ? (
            <Check className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
        </button>
      </div>
    );
  }

  return (
    <div className={cn('relative', className)}>
      <Link
        to={`/dishes/${dish.id}`}
        className="block overflow-hidden rounded-[24px] border border-[#eadccb]/70 bg-paper shadow-[0_10px_24px_-18px_rgba(70,45,28,0.5)] transition active:scale-[0.985]"
      >
        <DishImage
          category={dish.category}
          name={dish.name}
          imagePath={dish.imagePath}
          className="aspect-[4/3] w-full"
        />
        <div className="px-3.5 pb-3.5 pt-2.5">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex h-[22px] items-center rounded-full bg-[#f4ecdf] px-2 text-[10.5px] font-medium text-[#8a7764]">
              {categoryLabel(dish.category)}
            </span>
            <span className="truncate text-[11px] text-muted">
              {cookedAgoLabel(dish.daysSinceCooked, dish.lastCookedOn)}
            </span>
          </div>
          <p className="mt-1.5 truncate text-[16px] font-semibold tracking-tight text-ink">
            {dish.name}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#aa9989]">
            由 {dish.createdBy.nickname} 添加
          </p>
        </div>
      </Link>
      <button
        type="button"
        onClick={handleAdd}
        aria-label={inBasket ? '已在点菜篮' : `点${dish.name}`}
        className={cn(
          'absolute bottom-[70px] right-2.5 flex h-9 w-9 items-center justify-center rounded-full shadow-md backdrop-blur transition active:scale-95',
          inBasket ? 'bg-sage text-white' : 'bg-white/92 text-brand',
        )}
      >
        {inBasket ? (
          <Check className="h-[17px] w-[17px]" />
        ) : (
          <Plus className="h-[17px] w-[17px]" />
        )}
      </button>
    </div>
  );
}
