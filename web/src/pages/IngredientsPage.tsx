import { useDeferredValue, useState } from 'react';
import {
  Carrot,
  ClipboardList,
  Pencil,
  Plus,
  ScanLine,
  Search,
  ShoppingBasket,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  INGREDIENT_CATEGORIES,
  INGREDIENT_CATEGORY_LABELS,
  type IngredientCategory,
  type IngredientDto,
} from '@eatmenu/shared';
import {
  useAddShoppingItem,
  useCreateIngredient,
  useDeleteIngredient,
  useIngredients,
  useRemoveShoppingItem,
  useShoppingCurrent,
  useUpdateIngredient,
} from '../api/hooks';
import { ApiError } from '../api/client';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { FormField, inputClass, textareaClass } from '../components/FormField';
import { PageHeader } from '../components/PageHeader';
import { PageSpinner } from '../components/Loading';
import { Sheet } from '../components/Sheet';
import { ShoppingListCard } from '../components/ShoppingListCard';
import { IngredientScanner } from '../components/IngredientScanner';
import { cn } from '../lib/cn';

interface IngredientForm {
  name: string;
  category: IngredientCategory;
  defaultUnit: string;
  note: string;
}

const EMPTY_FORM: IngredientForm = {
  name: '',
  category: 'VEGETABLE',
  defaultUnit: '',
  note: '',
};

export function IngredientsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [category, setCategory] = useState<'ALL' | IngredientCategory>('ALL');
  const [usage, setUsage] = useState<'ALL' | 'used' | 'unused'>('ALL');
  const [pendingOnly, setPendingOnly] = useState(false);
  const ingredients = useIngredients(deferredSearch.trim() || undefined);
  const current = useShoppingCurrent();
  const createIngredient = useCreateIngredient();
  const updateIngredient = useUpdateIngredient();
  const deleteIngredient = useDeleteIngredient();
  const addShopping = useAddShoppingItem();
  const removeShopping = useRemoveShoppingItem();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<IngredientDto | null>(null);
  const [form, setForm] = useState<IngredientForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IngredientDto | null>(null);
  const [buyTarget, setBuyTarget] = useState<IngredientDto | null>(null);
  const [buyNoteInput, setBuyNoteInput] = useState('');
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setSheetOpen(true);
  };

  const openEdit = (ingredient: IngredientDto) => {
    setEditing(ingredient);
    setForm({
      name: ingredient.name,
      category: ingredient.category ?? 'OTHER',
      defaultUnit: ingredient.defaultUnit ?? '',
      note: ingredient.note ?? '',
    });
    setFormError(null);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    const name = form.name.trim();
    if (!name) {
      setFormError('食材名称不能为空');
      return;
    }
    setFormError(null);
    const body = {
      name,
      category: form.category,
      defaultUnit: form.defaultUnit.trim() || null,
      note: form.note.trim() || null,
    };
    try {
      if (editing) {
        await updateIngredient.mutateAsync({ id: editing.id, body });
        toast.success('食材已经更新');
      } else {
        await createIngredient.mutateAsync(body);
        toast.success('食材已经加入食材库');
      }
      setSheetOpen(false);
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : '保存失败，请稍后再试',
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await deleteIngredient.mutateAsync(target.id);
      toast.success(`已删除食材「${target.name}」`);
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '删除失败，请稍后再试',
      );
    }
  };

  const openBuySheet = (ingredient: IngredientDto) => {
    setBuyTarget(ingredient);
    setBuyNoteInput('');
  };

  const handleMarkNeedBuy = async () => {
    if (!buyTarget) return;
    const target = buyTarget;
    setBuyTarget(null);
    try {
      await addShopping.mutateAsync({
        ingredientId: target.id,
        buyNote: buyNoteInput.trim() || null,
      });
      toast.success(`「${target.name}」已加入这趟买菜单`);
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '操作失败，请稍后再试',
      );
    }
  };

  const handleRemoveFromList = async (itemId: string, name: string) => {
    setBusyItemId(itemId);
    try {
      await removeShopping.mutateAsync(itemId);
      toast.success(`「${name}」已从买菜单移除`);
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '操作失败，请稍后再试',
      );
    } finally {
      setBusyItemId(null);
    }
  };

  const allIngredients = ingredients.data ?? [];
  const categoryCounts = new Map<IngredientCategory, number>();
  for (const item of allIngredients) {
    const key = item.category ?? 'OTHER';
    categoryCounts.set(key, (categoryCounts.get(key) ?? 0) + 1);
  }
  const pendingCount = allIngredients.filter((item) => item.needsBuy).length;
  const hasFilters = category !== 'ALL' || usage !== 'ALL' || pendingOnly;
  const filteredIngredients = allIngredients.filter((item) => {
    if (category !== 'ALL' && (item.category ?? 'OTHER') !== category) {
      return false;
    }
    if (usage === 'used' && item.usageCount === 0) return false;
    if (usage === 'unused' && item.usageCount > 0) return false;
    if (pendingOnly && !item.needsBuy) return false;
    return true;
  });
  const groups = INGREDIENT_CATEGORIES.map((categoryValue) => ({
    category: categoryValue,
    items: filteredIngredients.filter(
      (item) => (item.category ?? 'OTHER') === categoryValue,
    ),
  })).filter((group) => group.items.length > 0);
  const clearFilters = () => {
    setCategory('ALL');
    setUsage('ALL');
    setPendingOnly(false);
  };

  return (
    <div className="animate-fade-up pb-8">
      <PageHeader
        title="食材库"
        subtitle="家里常用食材，也能顺手补进菜品里"
        backTo="/settings"
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScanOpen(true)}
              aria-label="拍照识食材"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/65 text-ink-soft transition hover:bg-white active:scale-95"
            >
              <ScanLine className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/shopping')}
              aria-label="打开买菜单"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/65 text-ink-soft transition hover:bg-white active:scale-95"
            >
              <ClipboardList className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={openCreate}
              aria-label="添加食材"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white shadow-[0_8px_18px_-8px_rgba(201,85,63,0.7)]"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        }
      />

      <div className="px-5 pt-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b2a08d]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="找食材，比如「五花肉」"
            className="h-11 w-full rounded-2xl border border-line bg-paper pl-10 pr-10 text-[14px] text-ink outline-none placeholder:text-[#b5a696] focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="清空搜索"
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-black/[0.04]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {allIngredients.length > 0 && (
        <div className="space-y-2 px-5 pt-3">
          <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5">
            <Chip active={category === 'ALL'} onClick={() => setCategory('ALL')}>
              全部 {allIngredients.length}
            </Chip>
            {INGREDIENT_CATEGORIES.map((categoryValue) => {
              const count = categoryCounts.get(categoryValue) ?? 0;
              if (count === 0) return null;
              return (
                <Chip
                  key={categoryValue}
                  active={category === categoryValue}
                  onClick={() => setCategory(categoryValue)}
                >
                  {INGREDIENT_CATEGORY_LABELS[categoryValue]} {count}
                </Chip>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'used', 'unused'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setUsage(value)}
                className={cn(
                  'h-7 rounded-full px-2.5 text-[11px] font-medium transition',
                  usage === value
                    ? 'bg-[#2f2823] text-white'
                    : 'bg-white/70 text-muted hover:text-ink',
                )}
              >
                {value === 'ALL'
                  ? '全部用途'
                  : value === 'used'
                    ? '已用于菜品'
                    : '未使用'}
              </button>
            ))}
            {pendingCount > 0 && (
              <button
                type="button"
                onClick={() => setPendingOnly((value) => !value)}
                className={cn(
                  'flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition',
                  pendingOnly
                    ? 'bg-[#2f2823] text-white'
                    : 'bg-white/70 text-[#a06a38] hover:text-ink',
                )}
              >
                <ShoppingBasket className="h-3 w-3" />
                只看待买 {pendingCount}
              </button>
            )}
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-7 rounded-full px-2.5 text-[11px] font-medium text-brand"
              >
                清空筛选
              </button>
            )}
          </div>
        </div>
      )}

      {current.data && (
        <div className="px-5 pt-3">
          <ShoppingListCard list={current.data} />
        </div>
      )}

      {ingredients.isPending && <PageSpinner label="正在打开食材库…" />}

      {ingredients.isError && (
        <ErrorState
          error={ingredients.error}
          onRetry={() => void ingredients.refetch()}
          title="食材库没打开"
        />
      )}

      {ingredients.data && ingredients.data.length === 0 && (
        <div className="px-5 pt-5">
          <EmptyState
            icon={Carrot}
            title={search ? '没找到这个食材' : '食材库还是空的'}
            description={
              search
                ? '换个叫法试试，或者把它加进食材库。'
                : '先把常买的菜、肉、调料记下来，之后给菜品补充食材就很方便。'
            }
            action={
              <Button
                icon={<Plus className="h-4 w-4" />}
                onClick={openCreate}
              >
                添加食材
              </Button>
            }
          />
        </div>
      )}

      {allIngredients.length > 0 && groups.length === 0 && (
        <div className="px-5 pt-6">
          <div className="flex flex-col items-center gap-2 rounded-[22px] border border-dashed border-[#dfcfbc] bg-white/45 px-4 py-8 text-center">
            <p className="text-[13px] font-medium text-ink">
              没有符合筛选条件的食材
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="text-[12px] font-medium text-brand"
            >
              清空筛选
            </button>
          </div>
        </div>
      )}

      {groups.length > 0 && (
        <div className="mt-4 space-y-5 px-5">
          {groups.map((group) => (
            <section key={group.category}>
              <h2 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink-soft">
                <span className="h-1.5 w-1.5 rounded-full bg-brand/60" />
                {INGREDIENT_CATEGORY_LABELS[group.category]}
                <span className="text-[10px] font-normal text-muted">
                  {group.items.length}
                </span>
              </h2>
              <div className="divide-y divide-[#efe3d5] overflow-hidden rounded-[22px] border border-[#eadccb]/75 bg-paper">
                {group.items.map((ingredient) => (
                  <div key={ingredient.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <p className="truncate text-[14px] font-medium text-ink">
                          {ingredient.name}
                        </p>
                        {ingredient.defaultUnit && (
                          <span className="text-[10.5px] text-muted">
                            {ingredient.defaultUnit}
                          </span>
                        )}
                        {ingredient.needsBuy && (
                          <span className="shrink-0 rounded-full bg-apricot-soft px-1.5 py-0.5 text-[10px] font-medium text-[#a06a38]">
                            待买{ingredient.buyNote ? ` · ${ingredient.buyNote}` : ''}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {ingredient.usageCount > 0
                          ? `被 ${ingredient.usageCount} 道菜用到`
                          : '还没关联菜品'}
                        {ingredient.note ? ` · ${ingredient.note}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={
                        ingredient.pendingShoppingItemId !== null &&
                        ingredient.pendingShoppingItemId === busyItemId
                      }
                      onClick={() => {
                        if (
                          ingredient.needsBuy &&
                          ingredient.pendingShoppingItemId
                        ) {
                          void handleRemoveFromList(
                            ingredient.pendingShoppingItemId,
                            ingredient.name,
                          );
                        } else {
                          openBuySheet(ingredient);
                        }
                      }}
                      aria-label={
                        ingredient.needsBuy
                          ? `把${ingredient.name}从买菜单移除`
                          : `把${ingredient.name}加入买菜单`
                      }
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-full transition',
                        ingredient.needsBuy
                          ? 'bg-apricot-soft text-[#b57638]'
                          : 'text-muted hover:bg-[#f5eee3]',
                      )}
                    >
                      <ShoppingBasket className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(ingredient)}
                      aria-label={`编辑${ingredient.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-[#f5eee3]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ingredient)}
                      aria-label={`删除${ingredient.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#b07d6a] hover:bg-brand-soft"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Sheet
        open={!!buyTarget}
        onClose={() => setBuyTarget(null)}
        title="加入买菜单"
        description={
          buyTarget
            ? `「${buyTarget.name}」会加进这趟买菜单，买菜的人一眼就能看到。`
            : undefined
        }
      >
        <div className="space-y-4 pb-2">
          <FormField label="数量 / 备注" hint="选填">
            <input
              className={inputClass}
              value={buyNoteInput}
              onChange={(event) => setBuyNoteInput(event.target.value)}
              placeholder="买多少？比如 2 斤、一板"
              maxLength={60}
            />
          </FormField>
          <div className="space-y-2">
            <Button
              block
              loading={addShopping.isPending}
              onClick={() => void handleMarkNeedBuy()}
            >
              加入买菜单
            </Button>
            <Button block variant="ghost" onClick={() => setBuyTarget(null)}>
              取消
            </Button>
          </div>
        </div>
      </Sheet>

      <IngredientScanner
        open={scanOpen}
        onClose={() => setScanOpen(false)}
      />

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? '编辑食材' : '添加食材'}
        description="维护好食材库，给菜品补充用料会越来越顺手。"
      >
        <div className="space-y-4 pb-2">
          <FormField label="食材名称">
            <input
              className={inputClass}
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="五花肉、番茄、生抽…"
              maxLength={60}
            />
          </FormField>
          <FormField label="分类">
            <div className="flex flex-wrap gap-2">
              {INGREDIENT_CATEGORIES.map((category) => (
                <Chip
                  key={category}
                  active={form.category === category}
                  onClick={() =>
                    setForm((current) => ({ ...current, category }))
                  }
                >
                  {INGREDIENT_CATEGORY_LABELS[category]}
                </Chip>
              ))}
            </div>
          </FormField>
          <FormField label="默认单位" hint="选填，比如 克、个、把">
            <input
              className={inputClass}
              value={form.defaultUnit}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  defaultUnit: event.target.value,
                }))
              }
              placeholder="克"
              maxLength={16}
            />
          </FormField>
          <FormField label="备注" hint="选填">
            <textarea
              className={textareaClass}
              value={form.note}
              onChange={(event) =>
                setForm((current) => ({ ...current, note: event.target.value }))
              }
              placeholder="比如：买前腿肉也可以"
              maxLength={200}
            />
          </FormField>
          {formError && (
            <div className="rounded-2xl bg-brand-soft px-4 py-3 text-[13px] text-brand-deep">
              {formError}
            </div>
          )}
          <div className="space-y-2">
            <Button
              block
              loading={
                createIngredient.isPending || updateIngredient.isPending
              }
              onClick={handleSave}
            >
              保存
            </Button>
            <Button block variant="ghost" onClick={() => setSheetOpen(false)}>
              取消
            </Button>
          </div>
        </div>
      </Sheet>

      <Sheet
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="删除这个食材？"
        description={
          deleteTarget
            ? deleteTarget.usageCount > 0
              ? `「${deleteTarget.name}」正被 ${deleteTarget.usageCount} 道菜使用，删除后这些菜里的食材关联也会一起移除。`
              : `「${deleteTarget.name}」还没有关联菜品，删除后不会影响菜单。`
            : undefined
        }
      >
        <div className="space-y-2 pb-2">
          <Button block variant="danger" onClick={() => void handleDelete()}>
            确认删除
          </Button>
          <Button block variant="ghost" onClick={() => setDeleteTarget(null)}>
            先留着
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
