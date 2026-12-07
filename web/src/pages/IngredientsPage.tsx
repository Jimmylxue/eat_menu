import { useDeferredValue, useState } from 'react';
import {
  Carrot,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  INGREDIENT_CATEGORIES,
  INGREDIENT_CATEGORY_LABELS,
  type IngredientCategory,
  type IngredientDto,
} from '@eatmenu/shared';
import {
  useCreateIngredient,
  useDeleteIngredient,
  useIngredients,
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
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const ingredients = useIngredients(deferredSearch.trim() || undefined);
  const createIngredient = useCreateIngredient();
  const updateIngredient = useUpdateIngredient();
  const deleteIngredient = useDeleteIngredient();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<IngredientDto | null>(null);
  const [form, setForm] = useState<IngredientForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IngredientDto | null>(null);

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

  const groups = INGREDIENT_CATEGORIES.map((category) => ({
    category,
    items: (ingredients.data ?? []).filter(
      (item) => (item.category ?? 'OTHER') === category,
    ),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="animate-fade-up pb-8">
      <PageHeader
        title="食材库"
        subtitle="家里常用食材，也能顺手补进菜品里"
        backTo="/settings"
        action={
          <button
            type="button"
            onClick={openCreate}
            aria-label="添加食材"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white shadow-[0_8px_18px_-8px_rgba(201,85,63,0.7)]"
          >
            <Plus className="h-5 w-5" />
          </button>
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
