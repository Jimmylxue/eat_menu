import {
  ClipboardList,
  Home,
  ShoppingBasket,
  UserRound,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useBasket } from '../lib/basket';
import { cn } from '../lib/cn';

const TABS: Array<{
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}> = [
  { to: '/', label: '首页', icon: Home, end: true },
  { to: '/dishes', label: '菜品', icon: UtensilsCrossed },
  { to: '/order', label: '点菜', icon: ShoppingBasket },
  { to: '/orders', label: '订单', icon: ClipboardList },
  { to: '/settings', label: '我的', icon: UserRound },
];

export function BottomNav() {
  const { count } = useBasket();

  return (
    <nav className="fixed bottom-0 left-1/2 z-50 w-full max-w-[480px] -translate-x-1/2 border-t border-[#e8dacb]/80 bg-cream/92 backdrop-blur-xl">
      <div className="grid grid-cols-5 px-2 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 transition-colors',
                  isActive ? 'text-brand' : 'text-[#958473]',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'relative flex h-8 w-9 items-center justify-center rounded-xl transition-all',
                      isActive && 'bg-brand-soft',
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-[21px] w-[21px] transition-transform',
                        isActive && 'scale-[1.03]',
                      )}
                      strokeWidth={isActive ? 2.2 : 1.8}
                    />
                    {tab.to === '/order' && count > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-white shadow-sm">
                        {count}
                      </span>
                    )}
                  </span>
                  <span className="text-[10.5px] font-medium tracking-wide">
                    {tab.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
