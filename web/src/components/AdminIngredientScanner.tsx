import { useEffect, useRef, useState } from 'react';
import { Camera, Check, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import {
  INGREDIENT_CATEGORY_LABELS,
  type AdminFamilyItemDto,
  type RecognizedIngredientDto,
} from '@eatmenu/shared';
import {
  adminBatchCreateIngredients,
  adminRecognizeIngredients,
  AdminApiError,
} from '../api/admin';
import { Button } from './Button';
import { FormField, inputClass } from './FormField';
import { Sheet } from './Sheet';
import { cn } from '../lib/cn';

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

type Phase = 'pick' | 'analyzing' | 'review' | 'failed';

export function AdminIngredientScanner({
  open,
  families,
  onClose,
  onSaved,
}: {
  open: boolean;
  families: AdminFamilyItemDto[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>('pick');
  const [familyId, setFamilyId] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<RecognizedIngredientDto[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setFamilyId((current) => current || families[0]?.id || '');
      return;
    }
    setPhase('pick');
    setError(null);
    setItems([]);
    setSelected(new Set());
    setSaving(false);
    setPreview((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return null;
    });
    if (fileRef.current) fileRef.current.value = '';
  }, [open, families]);

  const errorMessage = (err: unknown) =>
    err instanceof AdminApiError || err instanceof Error
      ? err.message
      : '操作失败，请稍后再试';

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!familyId) {
      toast.error('先选择食材加到哪个家庭');
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('只支持 JPG、PNG、WebP 或 HEIC 图片');
      return;
    }
    if (file.size > MAX_SIZE) {
      toast.error('图片不能超过 5MB');
      return;
    }

    setPreview((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return URL.createObjectURL(file);
    });
    setPhase('analyzing');
    setError(null);
    try {
      const result = await adminRecognizeIngredients(file, familyId);
      setItems(result.items);
      setSelected(
        new Set(
          result.items
            .map((item, index) => ({ item, index }))
            .filter(({ item }) => !item.exists)
            .map(({ index }) => index),
        ),
      );
      setPhase('review');
    } catch (err) {
      setError(errorMessage(err));
      setPhase('failed');
    }
  };

  const toggle = (index: number) => {
    if (items[index]?.exists) return;
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const selectAll = () => {
    setSelected(
      new Set(
        items
          .map((item, index) => (item.exists ? -1 : index))
          .filter((index) => index >= 0),
      ),
    );
  };

  const handleSubmit = async () => {
    const chosen = items.filter((_, index) => selected.has(index));
    if (chosen.length === 0) {
      toast('先勾选要添加的食材');
      return;
    }
    setSaving(true);
    try {
      const result = await adminBatchCreateIngredients(
        familyId,
        chosen.map((item) => ({ name: item.name, category: item.category })),
      );
      toast.success(
        result.skipped.length > 0
          ? `已添加 ${result.created.length} 样，另有 ${result.skipped.length} 样已存在`
          : `已添加 ${result.created.length} 样食材`,
      );
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="拍照识食材"
      description="先选家庭，再上传食材照片，识别后批量加入该家庭的食材库。"
    >
      <div className="space-y-4 pb-2">
        <FormField label="加入哪个家庭">
          <select
            className={inputClass}
            value={familyId}
            disabled={phase !== 'pick'}
            onChange={(event) => setFamilyId(event.target.value)}
          >
            <option value="">请选择家庭</option>
            {families.map((family) => (
              <option key={family.id} value={family.id}>
                {family.name}
              </option>
            ))}
          </select>
        </FormField>

        {phase === 'pick' && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full flex-col items-center gap-2 rounded-[20px] border border-dashed border-[#dfcfbc] bg-[#fdf8f0] px-4 py-10 transition hover:border-brand/40"
          >
            <Camera className="h-8 w-8 text-[#b57638]" />
            <span className="text-[14px] font-medium text-ink">
              拍照或选择一张食材图片
            </span>
            <span className="text-[11px] text-muted">
              支持 JPG / PNG / WebP / HEIC，最大 5MB
            </span>
          </button>
        )}

        {preview && phase !== 'pick' && (
          <img
            src={preview}
            alt="待识别的食材图片"
            className="max-h-48 w-full rounded-[16px] border border-[#eadccb]/60 object-cover"
          />
        )}

        {phase === 'analyzing' && (
          <div className="flex flex-col items-center gap-2 py-3 text-[12.5px] text-muted">
            <LoaderCircle className="h-6 w-6 animate-spin text-brand" />
            正在识别图里的食材，大概需要几秒…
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

        {phase === 'review' && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] text-muted">
                识别到 {items.length} 样食材，勾选要加入的
              </p>
              <button
                type="button"
                onClick={selectAll}
                className="text-[12px] font-medium text-brand"
              >
                全选
              </button>
            </div>
            <div className="max-h-64 divide-y divide-[#efe3d5] overflow-y-auto rounded-[18px] border border-[#eadccb]/75 bg-paper">
              {items.map((item, index) => {
                const active = selected.has(index);
                return (
                  <button
                    key={`${item.name}-${index}`}
                    type="button"
                    disabled={item.exists}
                    onClick={() => toggle(index)}
                    className={cn(
                      'flex w-full items-center gap-3 px-4 py-2.5 text-left transition',
                      item.exists ? 'opacity-55' : 'hover:bg-[#fdf8f0]',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition',
                        active
                          ? 'border-brand bg-brand text-white'
                          : 'border-[#d9c7b2] text-transparent',
                      )}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">
                      {item.name}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#f5eee3] px-2 py-0.5 text-[10px] text-muted">
                      {INGREDIENT_CATEGORY_LABELS[item.category]}
                    </span>
                    {item.exists && (
                      <span className="shrink-0 text-[10px] text-muted">
                        已在库
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <Button
              block
              loading={saving}
              onClick={() => void handleSubmit()}
            >
              把选中的 {selected.size} 样加入家庭
            </Button>
          </>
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
