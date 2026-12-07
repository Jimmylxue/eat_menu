import type { ReactNode } from 'react';
import { Logo } from './Logo';
import { DishPlaceholder } from './DishPlaceholder';

export function AuthLayout({
  heading,
  subheading,
  children,
  footer,
  badge,
}: {
  heading: string;
  subheading: string;
  children: ReactNode;
  footer?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[480px] overflow-hidden bg-cream pt-[env(safe-area-inset-top)]">
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#f3d9c7]/55 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-[#e8edda]/70 blur-2xl" />

      <div className="relative px-7 pt-10">
        <div className="flex items-center justify-between">
          <Logo />
          {badge}
        </div>

        <div className="mt-9 flex items-end gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#b28a6e]">
              一家人的菜单
            </p>
            <h1 className="mt-2 text-[30px] font-semibold leading-[1.2] tracking-tight text-ink text-balance">
              {heading}
            </h1>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              {subheading}
            </p>
          </div>
          <div className="hidden h-[104px] w-[126px] shrink-0 overflow-hidden rounded-[24px] border border-white/70 shadow-[0_14px_30px_-20px_rgba(80,50,30,0.55)] min-[380px]:block">
            <DishPlaceholder category="OTHER" name="家味" />
          </div>
        </div>
      </div>

      <div className="relative mx-4 mt-8 rounded-t-[30px] border border-white/80 bg-paper px-6 pb-[calc(28px+env(safe-area-inset-bottom))] pt-6 shadow-[0_-18px_50px_-30px_rgba(80,50,30,0.35)]">
        {children}
        {footer && <div className="mt-6 text-center">{footer}</div>}
      </div>
    </div>
  );
}
