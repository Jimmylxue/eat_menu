import { useEffect, useRef, useState } from 'react';
import { Camera, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import {
  DISH_CATEGORIES,
  DISH_CATEGORY_LABELS,
  type AdminFamilyItemDto,
  type DishCategory,
} from '@eatmenu/shared';
import {
  adminCreateDish,
  adminRecognizeDish,
  AdminApiError,
} from '../api/admin';
import { Button } from './Button';
import { Chip } from './Chip';
import { FormField, inputClass, textareaClass } from './FormField';
import { Sheet } from './Sheet';

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

type Phase = 'pick' | 'analyzing' | 'review' | 'failed';

export function AdminDishScanner({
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
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<DishCategory>('OTHER');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setFamilyId((current) => current || families[0]?.id || '');
      return;
    }
    setPhase('pick');
    setFile(null);
    setError(null);
    setName('');
    setCategory('OTHER');
    setDescription('');
    setTagsInput('');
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

  const handleFile = async (picked: File | undefined) => {
    if (!picked) return;
    if (!familyId) {
      toast.error('先选择菜品加到哪个家庭');
      return;
    }
    if (!ALLOWED_TYPES.includes(picked.type)) {
      toast.error('只支持 JPG、PNG、WebP 或 HEIC 图片');
      return;
    }
    if (picked.size > MAX_SIZE) {
      toast.error('图片不能超过 5MB');
      return;
    }

    setFile(picked);
    setPreview((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return URL.createObjectURL(picked);
    });
    setPhase('analyzing');
    setError(null);
    try {
      const dish = await adminRecognizeDish(picked);
      setName(dish.name);
      setCategory(dish.category);
      setDescription(dish.description);
      setTagsInput(dish.tags.join(' '));
      setPhase('review');
    } catch (err) {
      setError(errorMessage(err));
      setPhase('failed');
    }
  };

  const handleSubmit = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      toast.error('菜名不能为空');
      return;
    }
    if (!familyId) {
      toast.error('先选择家庭');
      return;
    }
    const tags = tagsInput
      .split(/[,，\s]+/)
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 8);
    setSaving(true);
    try {
      await adminCreateDish({
        familyId,
        name: cleanName,
        category,
        description: description.trim(),
        tags,
        photo: file,
      });
      toast.success(`「${cleanName}」已加入该家庭的菜单`);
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
      title="拍照识菜品"
      description="先选家庭，再上传成菜照片；识别结果可以修改后再保存，照片会直接用作菜品图片。"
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
              拍照或选择一张菜品照片
            </span>
            <span className="text-[11px] text-muted">
              支持 JPG / PNG / WebP / HEIC，最大 5MB
            </span>
          </button>
        )}

        {preview && phase !== 'pick' && (
          <img
            src={preview}
            alt="待识别的菜品图片"
            className="max-h-48 w-full rounded-[16px] border border-[#eadccb]/60 object-cover"
          />
        )}

        {phase === 'analyzing' && (
          <div className="flex flex-col items-center gap-2 py-3 text-[12.5px] text-muted">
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

        {phase === 'review' && (
          <>
            <FormField label="菜名">
              <input
                className={inputClass}
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={60}
              />
            </FormField>
            <FormField label="分类">
              <div className="flex flex-wrap gap-2">
                {DISH_CATEGORIES.map((item) => (
                  <Chip
                    key={item}
                    active={category === item}
                    onClick={() => setCategory(item)}
                  >
                    {DISH_CATEGORY_LABELS[item]}
                  </Chip>
                ))}
              </div>
            </FormField>
            <FormField label="描述" hint="选填">
              <textarea
                className={textareaClass}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={2000}
              />
            </FormField>
            <FormField label="标签" hint="空格或逗号分隔，最多 8 个">
              <input
                className={inputClass}
                value={tagsInput}
                onChange={(event) => setTagsInput(event.target.value)}
                placeholder="快手 下饭"
              />
            </FormField>
            <div className="space-y-2">
              <Button block loading={saving} onClick={() => void handleSubmit()}>
                确认加入菜单
              </Button>
              <Button block variant="ghost" onClick={() => fileRef.current?.click()}>
                换张图片重新识别
              </Button>
            </div>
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
