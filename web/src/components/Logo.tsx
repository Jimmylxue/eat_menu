import { cn } from '../lib/cn';

export function BowlMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={cn('h-9 w-9', className)}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="12" fill="#C9553F" />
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
      <path
        d="M16 13c0-2.7 2-3.4 2-6M23 13c0-2.7 2-3.4 2-6"
        stroke="#F2B279"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <BowlMark />
      <span className="font-serif text-[22px] font-semibold tracking-[0.18em] text-ink">
        家味
      </span>
    </div>
  );
}
