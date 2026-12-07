import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { cn } from '../lib/cn';

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  block?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-white shadow-[0_10px_24px_-10px_rgba(201,85,63,0.65)] hover:bg-brand-deep active:scale-[0.985]',
  secondary:
    'bg-brand-soft text-brand-deep hover:bg-[#f0d5cb] active:scale-[0.985]',
  outline:
    'border border-line bg-paper/80 text-ink-soft hover:bg-white active:scale-[0.985]',
  ghost: 'text-muted hover:bg-black/[0.04] active:bg-black/[0.06]',
  danger:
    'bg-[#A63F32] text-white shadow-[0_10px_24px_-12px_rgba(166,63,50,0.6)] hover:bg-[#8f352a]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 rounded-xl px-3 text-[13px] gap-1.5',
  md: 'h-11 rounded-2xl px-4 text-[15px] gap-2',
  lg: 'h-[52px] rounded-2xl px-5 text-[16px] gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  block = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex select-none items-center justify-center font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-55',
        variantClasses[variant],
        sizeClasses[size],
        block && 'w-full',
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <LoaderCircle className="h-4 w-4 animate-spin" />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}
