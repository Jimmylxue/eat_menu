import { AlertCircle, RefreshCw } from 'lucide-react';
import { ApiError } from '../api/client';
import { Button } from './Button';

export function ErrorState({
  error,
  onRetry,
  title = '加载失败了',
}: {
  error?: unknown;
  onRetry?: () => void;
  title?: string;
}) {
  const message =
    error instanceof ApiError
      ? error.message
      : error instanceof Error
        ? error.message
        : '网络不太顺畅，稍后再试一次';

  return (
    <div className="mx-5 my-4 flex flex-col items-center rounded-[24px] border border-dashed border-[#dfcfbc] bg-white/50 px-6 py-9 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-[280px] text-[12px] leading-relaxed text-muted">
        {message}
      </p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          icon={<RefreshCw className="h-3.5 w-3.5" />}
          onClick={onRetry}
        >
          重新加载
        </Button>
      )}
    </div>
  );
}
