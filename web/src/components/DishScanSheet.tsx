import { useEffect, useRef, useState } from 'react';
import { Camera, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import type { DishRecognitionDto } from '@eatmenu/shared';
import { useRecognizeDish } from '../api/hooks';
import { ApiError } from '../api/client';
import { Button } from './Button';
import { Sheet } from './Sheet';

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

type Phase = 'pick' | 'analyzing' | 'failed';

export function DishScanSheet({
  open,
  onClose,
  onRecognized,
}: {
  open: boolean;
  onClose: () => void;
  onRecognized: (file: File, dish: DishRecognitionDto) => void;
}) {
  const recognize = useRecognizeDish();
  const fileRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>('pick');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setPhase('pick');
      setError(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  }, [open]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('只支持 JPG、PNG、WebP 或 HEIC 图片');
      return;
    }
    if (file.size > MAX_SIZE) {
      toast.error('图片不能超过 5MB');
      return;
    }
    setPhase('analyzing');
    setError(null);
    try {
      const dish = await recognize.mutateAsync(file);
      onRecognized(file, dish);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : '识别失败，请稍后重试',
      );
      setPhase('failed');
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="拍照识菜品"
      description="上传一张这道菜的照片，自动填写菜名、分类、描述和标签，照片也会用作菜品图片。"
    >
      <div className="space-y-4 pb-2">
        {phase === 'pick' && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full flex-col items-center gap-2 rounded-[20px] border border-dashed border-[#dfcfbc] bg-[#fdf8f0] px-4 py-10 transition hover:border-brand/40"
          >
            <Camera className="h-8 w-8 text-[#b57638]" />
            <span className="text-[14px] font-medium text-ink">
              拍照或选择一张菜品照片
            </span>
            <span className="text-[11px] text-muted">
              支持 JPG / PNG / WebP / HEIC，最大 5MB
            </span>
          </button>
        )}

        {phase === 'analyzing' && (
          <div className="flex flex-col items-center gap-2 py-6 text-[12.5px] text-muted">
            <LoaderCircle className="h-6 w-6 animate-spin text-brand" />
            正在看这张菜，大概需要几秒…
          </div>
        )}

        {phase === 'failed' && (
          <div className="space-y-3">
            <p className="rounded-2xl bg-brand-soft px-4 py-3 text-[12.5px] text-brand-deep">
              {error}
            </p>
            <Button block onClick={() => fileRef.current?.click()}>
              换张图片再试
            </Button>
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
      </div>
    </Sheet>
  );
}
