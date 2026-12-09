import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Camera,
  ChevronDown,
  LoaderCircle,
  Plus,
  ScanLine,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  DISH_CATEGORIES,
  DISH_CATEGORY_LABELS,
  INGREDIENT_CATEGORIES,
  INGREDIENT_CATEGORY_LABELS,
  type DishCategory,
  type DishRecognitionDto,
  type IngredientCategory,
  type RecognizedDishIngredientDto,
} from '@eatmenu/shared';
import {
  buildDishFormData,
  useBatchCreateIngredients,
  useCreateDish,
  useCreateIngredient,
  useDish,
  useIngredients,
  useUpdateDish,
  type DishFormValues,
} from '../api/hooks';
import { ApiError } from '../api/client';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { DishPlaceholder } from '../components/DishPlaceholder';
import { DishScanSheet } from '../components/DishScanSheet';
import { FormField, inputClass, textareaClass } from '../components/FormField';
import { IngredientPicker } from '../components/IngredientPicker';
import { PageHeader } from '../components/PageHeader';
import { PageSpinner } from '../components/Loading';
import { Sheet } from '../components/Sheet';
import { imageUrl } from '../lib/format';
import { cn } from '../lib/cn';

interface IngredientRow {
  key: string;
  ingredientId: string;
  quantity: string;
  unit: string;
  note: string;
}

const TAG_SUGGESTIONS = ['下饭', '清淡', '辣', '快手', '硬菜', '汤水', '拿手菜'];

function newRow(): IngredientRow {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ingredientId: '',
    quantity: '',
    unit: '',
    note: '',
  };
}

export function DishFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();
  const dish = useDish(id);
  const ingredientsQuery = useIngredients();
  const createDish = useCreateDish();
  const updateDish = useUpdateDish();
  const createIngredient = useCreateIngredient();
  const batchCreateIngredients = useBatchCreateIngredients();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [initializedId, setInitializedId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<DishCategory | ''>('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [rows, setRows] = useState<IngredientRow[]>([]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [pickerRowKey, setPickerRowKey] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [ingredientSheetOpen, setIngredientSheetOpen] = useState(false);
  const [newIngredientName, setNewIngredientName] = useState('');
  const [newIngredientCategory, setNewIngredientCategory] =
    useState<IngredientCategory>('VEGETABLE');
  const [newIngredientUnit, setNewIngredientUnit] = useState('');
  const [newIngredientError, setNewIngredientError] = useState<string | null>(
    null,
  );
  const [extraIngredients, setExtraIngredients] = useState<
    Array<{ id: string; name: string; defaultUnit: string | null }>
  >([]);

  useEffect(() => {
    if (dish.data && initializedId !== dish.data.id) {
      setName(dish.data.name);
      setCategory(dish.data.category);
      setDescription(dish.data.description);
      setTags(dish.data.tags);
      setRows(
        dish.data.dishIngredients.length > 0
          ? dish.data.dishIngredients.map((row) => ({
              key: `${row.id}-${Math.random().toString(36).slice(2, 7)}`,
              ingredientId: row.ingredientId,
              quantity: row.quantity === null ? '' : String(row.quantity),
              unit: row.unit ?? '',
              note: row.note ?? '',
            }))
          : [],
      );
      setInitializedId(dish.data.id);
    }
  }, [dish.data, initializedId]);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const existingImage = dish.data?.imagePath ?? null;
  const showExistingImage = existingImage && !removeImage && !photo;
  const ingredientOptions = useMemo(() => {
    const fromApi = ingredientsQuery.data ?? [];
    const known = new Set(fromApi.map((item) => item.id));
    return [
      ...fromApi,
      ...extraIngredients
        .filter((item) => !known.has(item.id))
        .map((item) => ({
          id: item.id,
          name: item.name,
          category: null,
          defaultUnit: item.defaultUnit,
          note: null,
          usageCount: 0,
          createdBy: { id: '', nickname: '', avatarColor: '' },
          createdAt: '',
        })),
    ];
  }, [ingredientsQuery.data, extraIngredients]);

  if (isEdit && dish.isPending) {
    return (
      <>
        <PageHeader title="编辑菜品" backTo={`/dishes/${id}`} />
        <PageSpinner label="正在打开这道菜…" />
      </>
    );
  }

  if (isEdit && (dish.isError || !dish.data)) {
    return (
      <>
        <PageHeader title="编辑菜品" backTo="/dishes" />
        <div className="px-5 py-10 text-center text-[13px] text-muted">
          这道菜暂时打不开，请返回再试。
        </div>
      </>
    );
  }

  const handleAddTag = (raw: string) => {
    const value = raw.trim().replace(/^#/, '');
    if (!value) return;
    if (value.length > 12) {
      toast('单个标签最多 12 个字');
      return;
    }
    if (tags.includes(value)) {
      setTagInput('');
      return;
    }
    if (tags.length >= 8) {
      toast('最多 8 个标签');
      return;
    }
    setTags((current) => [...current, value]);
    setTagInput('');
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('请选择图片文件');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast('图片不能超过 5MB');
      return;
    }
    setPhoto(file);
    setRemoveImage(false);
  };

  const handleAddRow = () => {
    if (rows.length >= 30) {
      toast('一道菜最多关联 30 种食材');
      return;
    }
    setRows((current) => [...current, newRow()]);
  };

  const handleRowChange = (
    key: string,
    patch: Partial<IngredientRow>,
  ) => {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const cleanName = name.trim();
    if (!cleanName) {
      setFormError('给这道菜起个名字吧');
      return;
    }
    if (!category) {
      setFormError('选一个菜品分类');
      return;
    }
    if (description.length > 2000) {
      setFormError('备注最多 2000 个字符');
      return;
    }

    const selectedRows = rows.filter(
      (row) => row.ingredientId || row.quantity || row.unit || row.note,
    );
    if (selectedRows.some((row) => !row.ingredientId)) {
      setFormError('有食材还没选择，检查一下食材那一栏');
      return;
    }
    const ids = selectedRows.map((row) => row.ingredientId);
    if (new Set(ids).size !== ids.length) {
      setFormError('同一种食材不能重复添加');
      return;
    }
    for (const row of selectedRows) {
      if (row.quantity.trim()) {
        const value = Number(row.quantity);
        if (!Number.isFinite(value) || value < 0) {
          setFormError(`「${row.unit || '食材'}」的用量需要是数字`);
          return;
        }
      }
    }

    const values: DishFormValues = {
      name: cleanName,
      category,
      description: description.trim(),
      tags,
      ingredients: selectedRows.map((row) => ({
        ingredientId: row.ingredientId,
        quantity: row.quantity.trim() ? Number(row.quantity) : null,
        unit: row.unit.trim() || null,
        note: row.note.trim() || null,
      })),
    };

    const formData = buildDishFormData(
      values,
      photo,
      removeImage && !photo,
    );

    try {
      if (isEdit && id) {
        await updateDish.mutateAsync({ id, form: formData });
        toast.success('菜品已经更新');
        navigate(`/dishes/${id}`);
      } else {
        const created = await createDish.mutateAsync(formData);
        toast.success('已经把这道菜记进家里的菜单');
        navigate(`/dishes/${created.id}`);
      }
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : '保存失败，请稍后再试',
      );
    }
  };

  const handleCreateIngredient = async () => {
    const name = newIngredientName.trim();
    if (!name) {
      setNewIngredientError('给食材起个名字');
      return;
    }
    setNewIngredientError(null);
    try {
      const created = await createIngredient.mutateAsync({
        name,
        category: newIngredientCategory,
        defaultUnit: newIngredientUnit.trim() || null,
      });
      setExtraIngredients((current) => [
        ...current,
        {
          id: created.id,
          name: created.name,
          defaultUnit: created.defaultUnit,
        },
      ]);
      if (rows.length > 0) {
        const last = rows[rows.length - 1];
        handleRowChange(last.key, {
          ingredientId: created.id,
          unit: last.unit || created.defaultUnit || '',
        });
      } else {
        setRows([
          {
            ...newRow(),
            ingredientId: created.id,
            unit: created.defaultUnit ?? '',
          },
        ]);
      }
      toast.success('食材已经加入食材库');
      setIngredientSheetOpen(false);
      setNewIngredientName('');
      setNewIngredientUnit('');
    } catch (error) {
      setNewIngredientError(
        error instanceof ApiError ? error.message : '创建失败',
      );
    }
  };

  const pending = createDish.isPending || updateDish.isPending;

  const applyScannedIngredients = async (
    scanned: RecognizedDishIngredientDto[],
  ): Promise<number> => {
    if (scanned.length === 0) return 0;
    const library = ingredientsQuery.data ?? [];
    const byName = new Map(
      library.map((item) => [item.name.trim().toLowerCase(), item]),
    );
    const missing = scanned.filter(
      (item) => !byName.has(item.name.toLowerCase()),
    );

    let created: typeof library = [];
    if (missing.length > 0) {
      try {
        const result = await batchCreateIngredients.mutateAsync(
          missing.map((item) => ({ name: item.name, category: item.category })),
        );
        created = result.created;
      } catch {
        toast('部分食材自动入库失败，可以在下面的「新建食材」里手动添加');
      }
    }

    const all = new Map(
      [...library, ...created].map((item) => [
        item.name.trim().toLowerCase(),
        item,
      ]),
    );
    const usedIds = new Set(
      rows.map((row) => row.ingredientId).filter(Boolean),
    );
    const additions: IngredientRow[] = [];
    for (const item of scanned) {
      if (rows.length + additions.length >= 30) break;
      const matched = all.get(item.name.toLowerCase());
      if (!matched || usedIds.has(matched.id)) continue;
      usedIds.add(matched.id);
      additions.push({
        ...newRow(),
        ingredientId: matched.id,
        quantity: item.quantity !== null ? String(item.quantity) : '',
        unit: item.unit ?? matched.defaultUnit ?? '',
      });
    }
    if (additions.length > 0) {
      setRows((current) => [...current, ...additions]);
    }
    return additions.length;
  };

  const handleScanned = async (dish: DishRecognitionDto) => {
    setName(dish.name);
    setCategory(dish.category);
    setDescription(dish.description);
    if (dish.tags.length > 0) {
      setTags((current) =>
        Array.from(new Set([...current, ...dish.tags])).slice(0, 8),
      );
    }
    setFormError(null);
    const added = await applyScannedIngredients(dish.ingredients);
    toast.success(
      added > 0
        ? `已填好菜名和分类，并带出 ${added} 样食材，确认后保存`
        : '已根据照片填好菜名、分类、描述和标签，确认后保存',
    );
  };

  return (
    <>
      <PageHeader
        title={isEdit ? '编辑菜品' : '添加一道菜'}
        subtitle={isEdit ? '把这道菜记得更完整一点' : '把家里的味道记下来'}
        backTo={isEdit ? `/dishes/${id}` : '/dishes'}
      />

      {!isEdit && (
        <div className="px-5 pt-2">
          <button
            type="button"
            onClick={() => setScanOpen(true)}
            className="flex w-full items-center gap-3 rounded-[20px] border border-dashed border-[#dfcfbc] bg-[#fdf8f0] px-4 py-3 text-left transition hover:border-brand/40"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-apricot-soft text-[#b57638]">
              <ScanLine className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-medium text-ink">
                拍照识菜品
              </span>
              <span className="mt-0.5 block text-[11px] text-muted">
                传一张成菜照片，自动填写菜名、分类、描述、标签和所需食材
              </span>
            </span>
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="animate-fade-up px-5 pb-8 pt-2">
        <div className="relative overflow-hidden rounded-[24px] border border-line bg-paper">
          <div className="relative aspect-[4/3] w-full overflow-hidden">
            {photoPreview ? (
              <img
                src={photoPreview}
                alt="菜品照片预览"
                className="h-full w-full object-cover"
              />
            ) : showExistingImage ? (
              <img
                src={imageUrl(existingImage) ?? ''}
                alt={name || '菜品照片'}
                className="h-full w-full object-cover"
              />
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="relative block h-full w-full bg-[#f5ecdf]"
              >
                <DishPlaceholder
                  category={category || 'OTHER'}
                  name={name || '新的家常菜'}
                />
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#2c2520]/18 text-white backdrop-blur-[1px]">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/85 text-brand shadow">
                    <Camera className="h-5 w-5" />
                  </span>
                  <span className="text-[12px] font-medium">
                    添加照片（可选）
                  </span>
                </span>
              </button>
            )}
            {(photoPreview || showExistingImage) && (
              <div className="absolute bottom-3 right-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-full bg-white/85 px-3 py-1.5 text-[11px] font-medium text-ink shadow-sm backdrop-blur"
                >
                  更换
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPhoto(null);
                    setRemoveImage(true);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#a65a45] shadow-sm backdrop-blur"
                  aria-label="移除照片"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              className="hidden"
              onChange={(event) => {
                handleFileChange(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </div>
          <p className="px-3.5 py-2 text-[11px] text-muted">
            照片不是必须的。没有照片时，家味会自动配一张好看的分类插画。
          </p>
        </div>

        <div className="mt-6 space-y-5">
          <FormField label="菜名">
            <input
              className={inputClass}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setFormError(null);
              }}
              placeholder="比如：番茄炒蛋"
              maxLength={60}
            />
          </FormField>

          <FormField label="分类">
            <div className="grid grid-cols-4 gap-2">
              {DISH_CATEGORIES.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setCategory(value);
                    setFormError(null);
                  }}
                  className={cn(
                    'h-10 rounded-xl border text-[12px] font-medium transition',
                    category === value
                      ? 'border-brand bg-brand text-white shadow-sm'
                      : 'border-line bg-paper text-muted hover:border-brand/40 hover:text-ink',
                  )}
                >
                  {DISH_CATEGORY_LABELS[value]}
                </button>
              ))}
            </div>
          </FormField>

          <FormField label="标签" hint="最多 8 个，方便之后按口味找菜">
            <div className="rounded-2xl border border-line bg-paper px-3 py-2.5">
              {tags.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex h-7 items-center gap-1 rounded-full bg-apricot-soft px-2.5 text-[12px] text-[#95602a]"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() =>
                          setTags((current) =>
                            current.filter((item) => item !== tag),
                          )
                        }
                        aria-label={`移除标签 ${tag}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <input
                value={tagInput}
                onChange={(event) => setTagInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ',') {
                    event.preventDefault();
                    handleAddTag(tagInput);
                  }
                }}
                onBlur={() => {
                  if (tagInput.trim()) handleAddTag(tagInput);
                }}
                placeholder="输入标签后回车，比如「下饭」"
                className="w-full bg-transparent py-1 text-[14px] text-ink outline-none placeholder:text-[#b5a696]"
                maxLength={12}
              />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {TAG_SUGGESTIONS.filter((item) => !tags.includes(item))
                .slice(0, 5)
                .map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleAddTag(item)}
                    className="rounded-full border border-line bg-white/60 px-2.5 py-1 text-[11px] text-muted hover:border-brand/30 hover:text-ink"
                  >
                    + {item}
                  </button>
                ))}
            </div>
          </FormField>

          <FormField
            label="备注"
            hint="口味、做法要点，或关于这道菜的一点记忆"
          >
            <textarea
              className={textareaClass}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="比如：阿明最爱，出锅前撒一把葱花。"
              maxLength={2000}
            />
          </FormField>

          <section>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[13px] font-semibold tracking-wide text-ink-soft">
                  所需食材
                  <span className="ml-1.5 text-[11px] font-normal text-muted">
                    选填
                  </span>
                </h2>
                <p className="mt-0.5 text-[11px] text-muted">
                  以后点菜时，可以按这些食材去买菜
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIngredientSheetOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-sage-soft px-2.5 py-1.5 text-[11px] font-medium text-sage"
              >
                <Plus className="h-3.5 w-3.5" />
                新建食材
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {rows.map((row) => (
                <div
                  key={row.key}
                  className="rounded-2xl border border-line bg-paper p-3"
                >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPickerRowKey(row.key)}
                      className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-[#fdf8f0] px-3 text-left outline-none transition focus:border-brand/50"
                    >
                      {(() => {
                        const selected = ingredientOptions.find(
                          (item) => item.id === row.ingredientId,
                        );
                        if (!selected) {
                          return (
                            <span className="text-[13px] text-[#b5a696]">
                              选择食材
                            </span>
                          );
                        }
                        return (
                          <>
                            <span className="truncate text-[13px] text-ink">
                              {selected.name}
                            </span>
                            {selected.defaultUnit && (
                              <span className="shrink-0 text-[10.5px] text-muted">
                                {selected.defaultUnit}
                              </span>
                            )}
                          </>
                        );
                      })()}
                      <ChevronDown className="ml-auto h-4 w-4 shrink-0 text-[#b9a692]" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRows((current) =>
                          current.filter((item) => item.key !== row.key),
                        )
                      }
                      aria-label="移除食材"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#b07d6a] hover:bg-brand-soft"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-[82px_82px_1fr] gap-2">
                    <input
                      value={row.quantity}
                      onChange={(event) =>
                        handleRowChange(row.key, {
                          quantity: event.target.value,
                        })
                      }
                      placeholder="用量"
                      inputMode="decimal"
                      className="h-9 rounded-xl border border-line bg-[#fdf8f0] px-2.5 text-[13px] outline-none focus:border-brand/50"
                    />
                    <input
                      value={row.unit}
                      onChange={(event) =>
                        handleRowChange(row.key, {
                          unit: event.target.value,
                        })
                      }
                      placeholder="单位"
                      className="h-9 rounded-xl border border-line bg-[#fdf8f0] px-2.5 text-[13px] outline-none focus:border-brand/50"
                      maxLength={16}
                    />
                    <input
                      value={row.note}
                      onChange={(event) =>
                        handleRowChange(row.key, {
                          note: event.target.value,
                        })
                      }
                      placeholder="备注（比如切块）"
                      className="h-9 min-w-0 rounded-xl border border-line bg-[#fdf8f0] px-2.5 text-[13px] outline-none focus:border-brand/50"
                      maxLength={120}
                    />
                  </div>
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              block
              className="mt-3"
              onClick={handleAddRow}
              icon={<Plus className="h-4 w-4" />}
            >
              添加食材
            </Button>
            {ingredientsQuery.data?.length === 0 && rows.length === 0 && (
              <p className="mt-2 text-center text-[11px] text-muted">
                食材库还是空的，先跳过也没关系。
              </p>
            )}
          </section>

          {formError && (
            <div className="rounded-2xl bg-brand-soft px-4 py-3 text-[13px] leading-relaxed text-brand-deep">
              {formError}
            </div>
          )}

          <div className="space-y-2.5 pt-2">
            <Button
              type="submit"
              size="lg"
              block
              loading={pending}
            >
              {isEdit ? '保存修改' : '记进家里的菜单'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              block
              onClick={() => navigate(isEdit ? `/dishes/${id}` : '/dishes')}
            >
              取消
            </Button>
          </div>
        </div>
      </form>

      <Sheet
        open={ingredientSheetOpen}
        onClose={() => setIngredientSheetOpen(false)}
        title="新建食材"
        description="先把家里常用的食材记下来，菜品里就能直接选了。"
      >
        <div className="space-y-4 pb-2">
          <FormField label="食材名称">
            <input
              className={inputClass}
              value={newIngredientName}
              onChange={(event) => {
                setNewIngredientName(event.target.value);
                setNewIngredientError(null);
              }}
              placeholder="比如：五花肉、番茄、生抽"
              maxLength={60}
            />
          </FormField>
          <FormField label="分类">
            <div className="flex flex-wrap gap-2">
              {INGREDIENT_CATEGORIES.map((value) => (
                <Chip
                  key={value}
                  active={newIngredientCategory === value}
                  onClick={() => setNewIngredientCategory(value)}
                >
                  {INGREDIENT_CATEGORY_LABELS[value]}
                </Chip>
              ))}
            </div>
          </FormField>
          <FormField label="默认单位" hint="选填，比如 克、个、把">
            <input
              className={inputClass}
              value={newIngredientUnit}
              onChange={(event) => setNewIngredientUnit(event.target.value)}
              placeholder="克"
              maxLength={16}
            />
          </FormField>
          {newIngredientError && (
            <div className="rounded-2xl bg-brand-soft px-4 py-3 text-[13px] text-brand-deep">
              {newIngredientError}
            </div>
          )}
          <div className="space-y-2">
            <Button
              block
              loading={createIngredient.isPending}
              onClick={handleCreateIngredient}
              icon={
                createIngredient.isPending ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )
              }
            >
              创建并加入这道菜
            </Button>
            <Button
              block
              variant="ghost"
              onClick={() => setIngredientSheetOpen(false)}
            >
              先不建了
            </Button>
          </div>
        </div>
      </Sheet>

      <DishScanSheet
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onRecognized={handleScanned}
      />

      <IngredientPicker
        open={pickerRowKey !== null}
        onClose={() => setPickerRowKey(null)}
        ingredients={ingredientOptions}
        selectedId={
          rows.find((row) => row.key === pickerRowKey)?.ingredientId ||
          undefined
        }
        usedIds={rows
          .filter((row) => row.key !== pickerRowKey)
          .map((row) => row.ingredientId)
          .filter(Boolean)}
        onSelect={(ingredient) => {
          if (!pickerRowKey) return;
          const target = rows.find((row) => row.key === pickerRowKey);
          handleRowChange(pickerRowKey, {
            ingredientId: ingredient.id,
            unit: target?.unit || ingredient.defaultUnit || '',
          });
          setPickerRowKey(null);
        }}
        onCreateRequest={(prefill) => {
          setPickerRowKey(null);
          setNewIngredientName(prefill);
          setNewIngredientUnit('');
          setNewIngredientError(null);
          setIngredientSheetOpen(true);
        }}
      />
    </>
  );
}
