import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/cn';

export function PageHeader({
  title,
  subtitle,
  backTo,
  onBack,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  backTo?: string;
  onBack?: () => void;
  action?: ReactNode;
  className?: string;
}) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (backTo) {
      navigate(backTo);
      return;
    }
    navigate(-1);
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-30 border-b border-transparent bg-cream/92 px-5 pb-3 pt-4 backdrop-blur-md',
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleBack}
          aria-label="返回"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/65 text-ink-soft transition hover:bg-white active:scale-95"
        >
          <ArrowLeft className="h-[19px] w-[19px]" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[19px] font-semibold tracking-tight text-ink">
            {title}
          </h1>
          {subtitle && (
            <p className="truncate text-[12px] text-muted">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
    </header>
  );
}
