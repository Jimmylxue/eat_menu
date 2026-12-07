import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../lib/cn';

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export function Chip({ active = false, className, ...props }: ChipProps) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex h-9 shrink-0 items-center justify-center rounded-full border px-3.5 text-[13px] font-medium transition',
        active
          ? 'border-brand bg-brand text-white shadow-sm'
          : 'border-line bg-paper text-muted hover:border-brand/40 hover:text-ink',
        className,
      )}
      {...props}
    />
  );
}

export function Tag({ children }: { children: string }) {
  return (
    <span className="inline-flex h-6 items-center rounded-full bg-apricot-soft px-2.5 text-[11px] font-medium text-[#9b6429]">
      {children}
    </span>
  );
}
