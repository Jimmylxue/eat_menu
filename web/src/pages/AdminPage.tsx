import {
  useDeferredValue,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { LogOut, Pencil, Plus, RefreshCw, ScanLine, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  INGREDIENT_CATEGORIES,
  INGREDIENT_CATEGORY_LABELS,
  ORDER_STATUS_LABELS,
  type AdminCertDto,
  type AdminDishItemDto,
  type AdminFamilyItemDto,
  type AdminIngredientDto,
  type AdminOrderItemDto,
  type AdminOverviewDto,
  type AdminSessionDto,
  type AdminShoppingOrderDto,
  type AdminUserItemDto,
  type IngredientCategory,
} from '@eatmenu/shared';
import * as adminApi from '../api/admin';
import { AdminApiError } from '../api/admin';
import { Button } from '../components/Button';
import { AdminDishScanner } from '../components/AdminDishScanner';
import { AdminIngredientScanner } from '../components/AdminIngredientScanner';
import { Chip } from '../components/Chip';
import { FormField, inputClass, textareaClass } from '../components/FormField';
import { Sheet } from '../components/Sheet';
import { cn } from '../lib/cn';

type Tab =
  | 'ingredients'
  | 'overview'
  | 'certs'
  | 'users'
  | 'families'
  | 'dishes'
  | 'orders'
  | 'shopping';

const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'ingredients', label: '食材' },
  { key: 'overview', label: '概览' },
  { key: 'certs', label: '证书' },
  { key: 'users', label: '用户' },
  { key: 'families', label: '家庭' },
  { key: 'dishes', label: '菜品' },
  { key: 'orders', label: '点菜' },
  { key: 'shopping', label: '买菜单' },
];

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Shanghai',
  }).format(new Date(iso));
}

function errorMessage(error: unknown): string {
  return error instanceof AdminApiError || error instanceof Error
    ? error.message
    : '操作失败，请稍后再试';
}

export function AdminPage() {
  const [session, setSession] = useState<AdminSessionDto | null | undefined>(
    undefined,
  );

  useEffect(() => {
    adminApi
      .adminMe()
      .then(setSession)
      .catch(() => setSession(null));
  }, []);

  if (session === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream text-[13px] text-muted">
        正在打开后台…
      </div>
    );
  }
  if (session === null) {
    return <AdminLogin onSuccess={setSession} />;
  }
  return <AdminDashboard session={session} onLoggedOut={() => setSession(null)} />;
}

function AdminLogin({
  onSuccess,
}: {
  onSuccess: (session: AdminSessionDto) => void;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!username.trim() || !password) {
      setError('请输入管理员账号和密码');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onSuccess(
        await adminApi.adminLogin({
          username: username.trim(),
          password,
        }),
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-5">
      <div className="w-full max-w-sm rounded-[26px] border border-[#eadccb]/75 bg-paper p-6 shadow-[0_16px_40px_-28px_rgba(70,45,28,0.6)]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#b28a6e]">
          家味 · 站长后台
        </p>
        <h1 className="mt-1 text-[24px] font-semibold tracking-tight text-ink">
          管理员登录
        </h1>
        <div className="mt-5 space-y-3">
          <input
            className={inputClass}
            placeholder="管理员账号"
            value={username}
            autoComplete="username"
            onChange={(event) => setUsername(event.target.value)}
          />
          <input
            className={inputClass}
            type="password"
            placeholder="密码"
            value={password}
            autoComplete="current-password"
            onChange={(event) => setPassword(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void submit();
            }}
          />
          {error && <p className="text-[12px] text-[#a65a45]">{error}</p>}
          <Button block loading={busy} onClick={() => void submit()}>
            登录
          </Button>
        </div>
      </div>
    </div>
  );
}

function AdminDashboard({
  session,
  onLoggedOut,
}: {
  session: AdminSessionDto;
  onLoggedOut: () => void;
}) {
  const [tab, setTab] = useState<Tab>('ingredients');
  const [families, setFamilies] = useState<AdminFamilyItemDto[]>([]);

  useEffect(() => {
    adminApi
      .adminFamilies()
      .then(setFamilies)
      .catch(() => undefined);
  }, []);

  const logout = async () => {
    await adminApi.adminLogout().catch(() => undefined);
    onLoggedOut();
  };

  return (
    <div className="min-h-screen bg-cream pb-12">
      <div className="mx-auto max-w-5xl px-5 py-6">
        <header className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#b28a6e]">
              家味 · 站长后台
            </p>
            <h1 className="text-[24px] font-semibold tracking-tight text-ink">
              数据管理
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[12px] text-muted">{session.username}</span>
            <button
              type="button"
              onClick={() => void logout()}
              className="flex h-9 items-center gap-1.5 rounded-full bg-white/70 px-3.5 text-[12px] font-medium text-muted transition hover:text-ink"
            >
              <LogOut className="h-3.5 w-3.5" />
              退出
            </button>
          </div>
        </header>

        <nav className="mt-4 flex flex-wrap gap-2">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                'h-8 rounded-full px-3.5 text-[12.5px] font-medium transition',
                tab === item.key
                  ? 'bg-brand text-white'
                  : 'bg-white/70 text-muted hover:text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-4">
          {tab === 'ingredients' && (
            <IngredientsTab families={families} />
          )}
          {tab === 'overview' && <OverviewTab />}
          {tab === 'certs' && <CertsTab />}
          {tab === 'users' && <UsersTab />}
          {tab === 'families' && <FamiliesTab rows={families} />}
          {tab === 'dishes' && <DishesTab families={families} />}
          {tab === 'orders' && <OrdersTab />}
          {tab === 'shopping' && <ShoppingTab />}
        </div>
      </div>
    </div>
  );
}

function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative max-w-sm">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b2a08d]" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-2xl border border-line bg-paper pl-10 pr-4 text-[13px] text-ink outline-none placeholder:text-[#b5a696] focus:border-brand/50"
      />
    </div>
  );
}

function FilterSelect({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-9 rounded-xl border border-line bg-paper px-2.5 text-[12.5px] text-ink outline-none focus:border-brand/50"
    >
      {children}
    </select>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden overflow-x-auto rounded-[20px] border border-[#eadccb]/75 bg-paper">
      {children}
    </div>
  );
}

function TableHead({ columns }: { columns: string[] }) {
  return (
    <thead>
      <tr className="border-b border-[#efe3d5] text-[11px] text-muted">
        {columns.map((column) => (
          <th key={column} className="whitespace-nowrap px-4 py-2.5 font-medium">
            {column}
          </th>
        ))}
      </tr>
    </thead>
  );
}

function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-8 text-center text-[12px] text-muted">
        {text}
      </td>
    </tr>
  );
}

interface IngredientForm {
  familyId: string;
  name: string;
  category: IngredientCategory;
  defaultUnit: string;
  note: string;
}

const EMPTY_FORM: IngredientForm = {
  familyId: '',
  name: '',
  category: 'OTHER',
  defaultUnit: '',
  note: '',
};

function IngredientsTab({ families }: { families: AdminFamilyItemDto[] }) {
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [category, setCategory] = useState<'ALL' | IngredientCategory>('ALL');
  const [familyFilter, setFamilyFilter] = useState('ALL');
  const [usage, setUsage] = useState<'ALL' | 'used' | 'unused'>('ALL');
  const [rows, setRows] = useState<AdminIngredientDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AdminIngredientDto | null>(null);
  const [form, setForm] = useState<IngredientForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminIngredientDto | null>(
    null,
  );

  const hasFilters =
    category !== 'ALL' || familyFilter !== 'ALL' || usage !== 'ALL';

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    adminApi
      .adminIngredients({
        search: deferredSearch.trim() || undefined,
        category: category === 'ALL' ? undefined : category,
        familyId: familyFilter === 'ALL' ? undefined : familyFilter,
        usage: usage === 'ALL' ? undefined : usage,
      })
      .then((data) => {
        if (!cancelled) setRows(data);
      })
      .catch(() => {
        if (!cancelled) toast.error('食材列表加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [deferredSearch, category, familyFilter, usage, reload]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, familyId: families[0]?.id ?? '' });
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (ingredient: AdminIngredientDto) => {
    setEditing(ingredient);
    setForm({
      familyId: ingredient.familyId,
      name: ingredient.name,
      category: ingredient.category ?? 'OTHER',
      defaultUnit: ingredient.defaultUnit ?? '',
      note: ingredient.note ?? '',
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = async () => {
    const name = form.name.trim();
    if (!name) {
      setFormError('食材名称不能为空');
      return;
    }
    if (!editing && !form.familyId) {
      setFormError('请选择食材所属家庭');
      return;
    }
    setSaving(true);
    setFormError(null);
    const body = {
      name,
      category: form.category,
      defaultUnit: form.defaultUnit.trim() || null,
      note: form.note.trim() || null,
    };
    try {
      if (editing) {
        await adminApi.adminUpdateIngredient(editing.id, body);
        toast.success('食材已更新');
      } else {
        await adminApi.adminCreateIngredient({
          ...body,
          familyId: form.familyId,
        });
        toast.success('食材已创建');
      }
      setEditorOpen(false);
      setReload((value) => value + 1);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await adminApi.adminDeleteIngredient(target.id);
      toast.success(`已删除「${target.name}」`);
      setReload((value) => value + 1);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="搜索食材名称"
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setScanOpen(true)}
            className="flex h-10 items-center gap-1.5 rounded-2xl bg-white/70 px-4 text-[13px] font-medium text-ink-soft transition hover:bg-white"
          >
            <ScanLine className="h-4 w-4 text-[#b57638]" />
            拍照识食材
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="flex h-10 items-center gap-1.5 rounded-2xl bg-brand px-4 text-[13px] font-medium text-white shadow-[0_8px_18px_-8px_rgba(201,85,63,0.7)]"
          >
            <Plus className="h-4 w-4" />
            添加食材
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          value={category}
          onChange={(value) => setCategory(value as 'ALL' | IngredientCategory)}
        >
          <option value="ALL">全部分类</option>
          {INGREDIENT_CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {INGREDIENT_CATEGORY_LABELS[item]}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect value={familyFilter} onChange={setFamilyFilter}>
          <option value="ALL">全部家庭</option>
          {families.map((family) => (
            <option key={family.id} value={family.id}>
              {family.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect
          value={usage}
          onChange={(value) => setUsage(value as 'ALL' | 'used' | 'unused')}
        >
          <option value="ALL">全部用途</option>
          <option value="used">已用于菜品</option>
          <option value="unused">未使用</option>
        </FilterSelect>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setCategory('ALL');
              setFamilyFilter('ALL');
              setUsage('ALL');
            }}
            className="h-9 rounded-xl px-2.5 text-[12px] font-medium text-brand"
          >
            清空筛选
          </button>
        )}
        <span className="ml-auto text-[11.5px] text-muted">
          共 {rows.length} 样
        </span>
      </div>

      <Panel>
        <table className="w-full text-left text-[12.5px]">
          <TableHead
            columns={['食材', '分类', '单位', '家庭', '用途', '备注', '操作']}
          />
          <tbody>
            {loading && <EmptyRow colSpan={7} text="加载中…" />}
            {!loading && rows.length === 0 && (
              <EmptyRow colSpan={7} text="没有找到食材" />
            )}
            {!loading &&
              rows.map((ingredient) => (
                <tr
                  key={ingredient.id}
                  className="border-b border-[#f3e9dc] last:border-0"
                >
                  <td className="px-4 py-2.5 font-medium text-ink">
                    {ingredient.name}
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    {ingredient.category
                      ? INGREDIENT_CATEGORY_LABELS[ingredient.category]
                      : '其他'}
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    {ingredient.defaultUnit ?? '—'}
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    {ingredient.familyName}
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    {ingredient.usageCount > 0
                      ? `${ingredient.usageCount} 道菜用到`
                      : '未使用'}
                  </td>
                  <td className="max-w-[180px] truncate px-4 py-2.5 text-muted">
                    {ingredient.note ?? '—'}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(ingredient)}
                        aria-label={`编辑${ingredient.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-[#f5eee3]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(ingredient)}
                        aria-label={`删除${ingredient.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#b07d6a] hover:bg-brand-soft"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </Panel>

      <Sheet
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? '编辑食材' : '添加食材'}
        description={
          editing
            ? '修改会直接作用到该家庭的数据。'
            : '后台添加的食材会出现在对应家庭的食材库里。'
        }
      >
        <div className="space-y-4 pb-2">
          <FormField label="所属家庭">
            {editing ? (
              <input
                className={cn(inputClass, 'bg-[#f5eee3] text-muted')}
                value={editing.familyName}
                readOnly
              />
            ) : (
              <select
                className={inputClass}
                value={form.familyId}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    familyId: event.target.value,
                  }))
                }
              >
                <option value="">请选择家庭</option>
                {families.map((family) => (
                  <option key={family.id} value={family.id}>
                    {family.name}
                  </option>
                ))}
              </select>
            )}
          </FormField>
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
          <FormField label="默认单位" hint="选填">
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
              maxLength={200}
            />
          </FormField>
          {formError && (
            <div className="rounded-2xl bg-brand-soft px-4 py-3 text-[13px] text-brand-deep">
              {formError}
            </div>
          )}
          <div className="space-y-2">
            <Button block loading={saving} onClick={() => void handleSave()}>
              保存
            </Button>
            <Button block variant="ghost" onClick={() => setEditorOpen(false)}>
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

      <AdminIngredientScanner
        open={scanOpen}
        families={families}
        onClose={() => setScanOpen(false)}
        onSaved={() => setReload((value) => value + 1)}
      />
    </div>
  );
}

function OverviewTab() {
  const [data, setData] = useState<AdminOverviewDto | null>(null);

  useEffect(() => {
    adminApi
      .adminOverview()
      .then(setData)
      .catch(() => toast.error('概览加载失败'));
  }, []);

  const items: Array<[string, number | undefined]> = [
    ['家庭', data?.families],
    ['用户', data?.users],
    ['菜品', data?.dishes],
    ['食材', data?.ingredients],
    ['点菜订单', data?.mealOrders],
    ['买菜订单', data?.shoppingOrders],
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="rounded-[18px] border border-[#eadccb]/75 bg-paper p-4"
        >
          <p className="text-[12px] text-muted">{label}</p>
          <p className="mt-1 text-[24px] font-semibold tracking-tight text-ink">
            {value ?? '…'}
          </p>
        </div>
      ))}
    </div>
  );
}

const CERT_STATE_STYLES: Record<AdminCertDto['state'], string> = {
  valid: 'bg-sage-soft text-sage',
  expiring: 'bg-apricot-soft text-[#a06a38]',
  expired: 'bg-brand-soft text-brand-deep',
  error: 'bg-[#f1e8dd] text-muted',
};

const CERT_STATE_LABELS: Record<AdminCertDto['state'], string> = {
  valid: '正常',
  expiring: '即将到期',
  expired: '已过期',
  error: '探测失败',
};

function CertsTab() {
  const [rows, setRows] = useState<AdminCertDto[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setBusy(true);
    try {
      setRows(await adminApi.adminCerts());
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] text-muted">
          证书由服务器 certbot 自动续期，到期前 30 天开始续期尝试；数据为实时探测线上证书。
        </p>
        <button
          type="button"
          onClick={() => void load()}
          disabled={busy}
          className="flex h-9 items-center gap-1.5 rounded-full bg-white/70 px-3.5 text-[12px] font-medium text-muted transition hover:text-ink disabled:opacity-60"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', busy && 'animate-spin')} />
          刷新
        </button>
      </div>

      {rows === null && (
        <p className="py-6 text-center text-[12px] text-muted">探测中…</p>
      )}
      {rows !== null && rows.length === 0 && (
        <p className="py-6 text-center text-[12px] text-muted">
          还没有配置要监测的域名（CERTS_PROBE_DOMAINS）
        </p>
      )}
      {rows !== null && rows.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {rows.map((cert) => (
            <div
              key={cert.domain}
              className="rounded-[18px] border border-[#eadccb]/75 bg-paper p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[14px] font-semibold text-ink">
                  {cert.domain}
                </p>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium',
                    CERT_STATE_STYLES[cert.state],
                  )}
                >
                  {CERT_STATE_LABELS[cert.state]}
                </span>
              </div>
              {cert.state === 'error' ? (
                <p className="mt-2 text-[11.5px] text-muted">
                  {cert.error ?? '探测失败'}
                </p>
              ) : (
                <>
                  <p className="mt-2 text-[22px] font-semibold tracking-tight text-ink">
                    {cert.daysLeft !== null && cert.daysLeft >= 0 ? (
                      <>
                        {cert.daysLeft}
                        <span className="ml-1 text-[12px] font-normal text-muted">
                          天后到期
                        </span>
                      </>
                    ) : (
                      <span className="text-[16px] text-brand-deep">
                        已过期 {Math.abs(cert.daysLeft ?? 0)} 天
                      </span>
                    )}
                  </p>
                  {cert.expiresAt && (
                    <p className="mt-0.5 text-[11.5px] text-muted">
                      {new Intl.DateTimeFormat('zh-CN', {
                        dateStyle: 'long',
                        timeZone: 'Asia/Shanghai',
                      }).format(new Date(cert.expiresAt))}
                    </p>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function UsersTab() {
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [rows, setRows] = useState<AdminUserItemDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    adminApi
      .adminUsers(deferredSearch.trim() || undefined)
      .then((data) => {
        if (!cancelled) setRows(data);
      })
      .catch(() => {
        if (!cancelled) toast.error('用户列表加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [deferredSearch]);

  return (
    <div className="space-y-3">
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="搜索用户名或昵称"
      />
      <Panel>
        <table className="w-full text-left text-[12.5px]">
          <TableHead columns={['昵称', '用户名', '家庭', '注册时间']} />
          <tbody>
            {loading && <EmptyRow colSpan={4} text="加载中…" />}
            {!loading && rows.length === 0 && (
              <EmptyRow colSpan={4} text="没有找到用户" />
            )}
            {!loading &&
              rows.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-[#f3e9dc] last:border-0"
                >
                  <td className="px-4 py-2.5 font-medium text-ink">
                    {user.nickname}
                  </td>
                  <td className="px-4 py-2.5 text-muted">@{user.username}</td>
                  <td className="px-4 py-2.5 text-muted">
                    {user.familyName ?? '未加入家庭'}
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    {formatTime(user.createdAt)}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

function FamiliesTab({ rows }: { rows: AdminFamilyItemDto[] }) {
  return (
    <Panel>
      <table className="w-full text-left text-[12.5px]">
        <TableHead
          columns={['家庭', '创建者', '成员数', '邀请码', '创建时间']}
        />
        <tbody>
          {rows.length === 0 && <EmptyRow colSpan={5} text="还没有家庭" />}
          {rows.map((family) => (
            <tr key={family.id} className="border-b border-[#f3e9dc] last:border-0">
              <td className="px-4 py-2.5 font-medium text-ink">
                {family.name}
              </td>
              <td className="px-4 py-2.5 text-muted">
                {family.ownerNickname}
              </td>
              <td className="px-4 py-2.5 text-muted">{family.memberCount}</td>
              <td className="px-4 py-2.5 font-mono text-[11.5px] text-muted">
                {family.inviteCode}
              </td>
              <td className="px-4 py-2.5 text-muted">
                {formatTime(family.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function DishesTab({ families }: { families: AdminFamilyItemDto[] }) {
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [rows, setRows] = useState<AdminDishItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [scanOpen, setScanOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    adminApi
      .adminDishes(deferredSearch.trim() || undefined)
      .then((data) => {
        if (!cancelled) setRows(data);
      })
      .catch(() => {
        if (!cancelled) toast.error('菜品列表加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [deferredSearch, reload]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="搜索菜品名称"
        />
        <button
          type="button"
          onClick={() => setScanOpen(true)}
          className="flex h-10 items-center gap-1.5 rounded-2xl bg-white/70 px-4 text-[13px] font-medium text-ink-soft transition hover:bg-white"
        >
          <ScanLine className="h-4 w-4 text-[#b57638]" />
          拍照创建菜品
        </button>
      </div>
      <Panel>
        <table className="w-full text-left text-[12.5px]">
          <TableHead
            columns={['菜品', '家庭', '添加人', '状态', '添加时间']}
          />
          <tbody>
            {loading && <EmptyRow colSpan={5} text="加载中…" />}
            {!loading && rows.length === 0 && (
              <EmptyRow colSpan={5} text="没有找到菜品" />
            )}
            {!loading &&
              rows.map((dish) => (
                <tr
                  key={dish.id}
                  className="border-b border-[#f3e9dc] last:border-0"
                >
                  <td className="px-4 py-2.5 font-medium text-ink">
                    {dish.name}
                  </td>
                  <td className="px-4 py-2.5 text-muted">{dish.familyName}</td>
                  <td className="px-4 py-2.5 text-muted">{dish.createdBy}</td>
                  <td className="px-4 py-2.5 text-muted">
                    {dish.archived ? '已归档' : '在菜单中'}
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    {formatTime(dish.createdAt)}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </Panel>

      <AdminDishScanner
        open={scanOpen}
        families={families}
        onClose={() => setScanOpen(false)}
        onSaved={() => setReload((value) => value + 1)}
      />
    </div>
  );
}

function OrdersTab() {
  const [rows, setRows] = useState<AdminOrderItemDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .adminOrders()
      .then(setRows)
      .catch(() => toast.error('订单列表加载失败'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Panel>
      <table className="w-full text-left text-[12.5px]">
        <TableHead
          columns={['点菜人', '家庭', '状态', '菜数', '下单时间']}
        />
        <tbody>
          {loading && <EmptyRow colSpan={5} text="加载中…" />}
          {!loading && rows.length === 0 && (
            <EmptyRow colSpan={5} text="还没有点菜订单" />
          )}
          {!loading &&
            rows.map((order) => (
              <tr key={order.id} className="border-b border-[#f3e9dc] last:border-0">
                <td className="px-4 py-2.5 font-medium text-ink">
                  {order.requester}
                </td>
                <td className="px-4 py-2.5 text-muted">{order.familyName}</td>
                <td className="px-4 py-2.5 text-muted">
                  {ORDER_STATUS_LABELS[order.status]}
                </td>
                <td className="px-4 py-2.5 text-muted">{order.dishCount}</td>
                <td className="px-4 py-2.5 text-muted">
                  {formatTime(order.createdAt)}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </Panel>
  );
}

function ShoppingTab() {
  const [rows, setRows] = useState<AdminShoppingOrderDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .adminShoppingOrders()
      .then(setRows)
      .catch(() => toast.error('买菜单加载失败'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Panel>
      <table className="w-full text-left text-[12.5px]">
        <TableHead
          columns={['家庭', '状态', '清单', '创建时间', '结单时间']}
        />
        <tbody>
          {loading && <EmptyRow colSpan={5} text="加载中…" />}
          {!loading && rows.length === 0 && (
            <EmptyRow colSpan={5} text="还没有买菜订单" />
          )}
          {!loading &&
            rows.map((order) => (
              <tr key={order.id} className="border-b border-[#f3e9dc] last:border-0">
                <td className="px-4 py-2.5 font-medium text-ink">
                  {order.familyName}
                </td>
                <td className="px-4 py-2.5 text-muted">
                  {order.status === 'OPEN' ? '进行中' : '已完结'}
                </td>
                <td className="px-4 py-2.5 text-muted">
                  买到 {order.boughtCount}/{order.itemCount} 样
                </td>
                <td className="px-4 py-2.5 text-muted">
                  {formatTime(order.createdAt)}
                </td>
                <td className="px-4 py-2.5 text-muted">
                  {order.completedAt ? formatTime(order.completedAt) : '—'}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </Panel>
  );
}
