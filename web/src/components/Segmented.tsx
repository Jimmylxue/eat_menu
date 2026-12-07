import { cn } from '../lib/cn';

interface SegmentedProps<T extends string | number> {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  className,
}: SegmentedProps<T>) {
  return (
    <div
      className={cn(
        'flex rounded-2xl border border-line bg-[#f3eadf] p-1',
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'h-9 flex-1 rounded-xl px-3 text-[13px] font-medium transition-all',
            value === option.value
              ? 'bg-paper text-ink shadow-[0_2px_8px_rgba(80,55,35,0.08)]'
              : 'text-muted hover:text-ink-soft',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
