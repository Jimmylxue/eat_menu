import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export function FormField({
  label,
  hint,
  error,
  action,
  children,
  className,
}: {
  label?: string;
  hint?: string;
  error?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-2', className)}>
      {(label || action) && (
        <div className="flex items-center justify-between gap-3">
          {label && (
            <label className="text-[13px] font-semibold tracking-wide text-ink-soft">
              {label}
            </label>
          )}
          {action}
        </div>
      )}
      {children}
      {error ? (
        <p className="text-[12px] text-brand">{error}</p>
      ) : hint ? (
        <p className="text-[12px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const inputClass =
  'w-full rounded-2xl border border-line bg-paper px-4 py-3 text-[15px] text-ink placeholder:text-[#b5a696] outline-none transition focus:border-brand/60 focus:ring-4 focus:ring-brand/10';

export const textareaClass = cn(inputClass, 'min-h-[104px] resize-none leading-relaxed');
