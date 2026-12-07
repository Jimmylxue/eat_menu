import { LoaderCircle } from 'lucide-react';
import { cn } from '../lib/cn';

export function PageSpinner({ label = '正在准备…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-muted">
      <LoaderCircle className="h-6 w-6 animate-spin text-brand" />
      <p className="text-[13px]">{label}</p>
    </div>
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-[22px] bg-white/60',
        className,
      )}
    />
  );
}

export function ScreenLoader() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-cream">
      <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-brand shadow-[0_16px_40px_-16px_rgba(201,85,63,0.7)]">
        <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
          <path
            d="M7 19h26c0 8.5-5.6 13.4-13 13.4S7 27.5 7 19Z"
            fill="#FFF8EF"
          />
          <path
            d="M6 19h28"
            stroke="#FFF8EF"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="flex items-center gap-2 text-[13px] text-muted">
        <LoaderCircle className="h-4 w-4 animate-spin" />
        正在打开家里的菜单…
      </div>
    </div>
  );
}
