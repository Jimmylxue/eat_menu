import { useState } from 'react';
import {
  Check,
  Plus,
  RotateCcw,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { WishDto, WishStatus } from '@eatmenu/shared';
import {
  useConvertWish,
  useCreateWish,
  useUpdateWishStatus,
  useWishes,
} from '../api/hooks';
import { ApiError } from '../api/client';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { FormField, inputClass, textareaClass } from '../components/FormField';
import { PageHeader } from '../components/PageHeader';
import { Segmented } from '../components/Segmented';
import { Sheet } from '../components/Sheet';
import { SkeletonCard } from '../components/Loading';
import { shortDate } from '../lib/format';

export function WishesPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<WishStatus>('OPEN');
  const wishes = useWishes(status);
  const createWish = useCreateWish();
  const convertWish = useConvertWish();
  const updateStatus = useUpdateWishStatus();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleCreate = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('想吃的菜叫什么？');
      return;
    }
    setFormError(null);
    try {
      await createWish.mutateAsync({
        title: cleanTitle,
        note: note.trim() || undefined,
      });
      setTitle('');
      setNote('');
      setSheetOpen(false);
      toast.success('已经把这道心愿放进清单里了');
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : '提交失败，请稍后再试',
      );
    }
  };

  const handleConvert = async (wish: WishDto) => {
    setBusyId(wish.id);
    try {
      const result = await convertWish.mutateAsync(wish.id);
      toast.success(`「${wish.title}」已经加入家里的菜谱`, {
        action: result.acceptedDishId
          ? {
              label: '去补充信息',
              onClick: () =>
                navigate(`/dishes/${result.acceptedDishId}/edit`),
            }
          : undefined,
      });
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '操作失败，请稍后再试',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (wish: WishDto) => {
    setBusyId(wish.id);
    try {
      await updateStatus.mutateAsync({
        id: wish.id,
        status: wish.status === 'DONE' ? 'OPEN' : 'DONE',
      });
      toast.success(
        wish.status === 'DONE' ? '已经重新放回想吃清单' : '标记为已实现',
      );
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '操作失败，请稍后再试',
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="animate-fade-up pb-8">
      <PageHeader
        title="想吃清单"
        subtitle="家里还没做过，但有人惦记着的味道"
        backTo="/settings"
        action={
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-label="添加心愿"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white shadow-[0_8px_18px_-8px_rgba(201,85,63,0.7)]"
          >
            <Plus className="h-5 w-5" />
          </button>
        }
      />

      <div className="px-5 pt-3">
        <Segmented
          value={status}
          onChange={(value) => setStatus(value)}
          options={[
            { value: 'OPEN', label: '想吃' },
            { value: 'DONE', label: '已实现' },
          ]}
        />
      </div>

      {wishes.isPending && (
        <div className="mt-4 space-y-2.5 px-5">
          <SkeletonCard className="h-24" />
          <SkeletonCard className="h-24" />
        </div>
      )}

      {wishes.isError && (
        <ErrorState
          error={wishes.error}
          onRetry={() => void wishes.refetch()}
          title="清单没打开"
        />
      )}

      {wishes.data && wishes.data.length === 0 && (
        <div className="px-5 pt-5">
          <EmptyState
            icon={Sparkles}
            title={status === 'OPEN' ? '还没有人许愿' : '还没有已实现的心愿'}
            description={
              status === 'OPEN'
                ? '想吃但家里没做过？把它写下来，等哪天有空一起学着做。'
                : '从心愿变成家里餐桌上的一道菜，就会出现在这里。'
            }
            action={
              status === 'OPEN' ? (
                <Button
                  icon={<Plus className="h-4 w-4" />}
                  onClick={() => setSheetOpen(true)}
                >
                  写一个心愿
                </Button>
              ) : undefined
            }
          />
        </div>
      )}

      {wishes.data && wishes.data.length > 0 && (
        <div className="mt-4 space-y-2.5 px-5">
          {wishes.data.map((wish) => (
            <div
              key={wish.id}
              className="rounded-[22px] border border-[#eadccb]/75 bg-paper p-4 shadow-[0_8px_22px_-20px_rgba(70,45,28,0.45)]"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-apricot-soft text-[#b57638]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[17px] font-semibold tracking-tight text-ink">
                    {wish.title}
                  </p>
                  {wish.note && (
                    <p className="mt-1 text-[12px] leading-relaxed text-muted">
                      {wish.note}
                    </p>
                  )}
                  <div className="mt-2 flex items-center gap-1.5">
                    <Avatar
                      nickname={wish.createdBy.nickname}
                      color={wish.createdBy.avatarColor}
                      size="sm"
                    />
                    <span className="text-[11px] text-muted">
                      {wish.createdBy.nickname} · {shortDate(wish.createdAt.slice(0, 10))}
                    </span>
                  </div>
                </div>
              </div>

              {wish.status === 'OPEN' ? (
                <div className="mt-3 flex items-center gap-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    loading={busyId === wish.id && convertWish.isPending}
                    onClick={() => void handleConvert(wish)}
                    icon={<UtensilsCrossed className="h-3.5 w-3.5" />}
                  >
                    加入菜谱
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyId === wish.id}
                    onClick={() => void handleToggleStatus(wish)}
                  >
                    已实现
                  </Button>
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-2">
                  {wish.acceptedDish ? (
                    <Link
                      to={`/dishes/${wish.acceptedDish.id}`}
                      className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl bg-sage-soft px-3 py-2 text-[12px] font-medium text-sage"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span className="truncate">
                        已经在菜谱里：{wish.acceptedDish.name}
                      </span>
                    </Link>
                  ) : (
                    <div className="flex flex-1 items-center gap-1.5 rounded-xl bg-sage-soft px-3 py-2 text-[12px] text-sage">
                      <Check className="h-3.5 w-3.5" />
                      已实现
                    </div>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyId === wish.id}
                    onClick={() => void handleToggleStatus(wish)}
                    icon={<RotateCcw className="h-3.5 w-3.5" />}
                  >
                    重新想吃
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="许个想吃的心愿"
        description="写下想吃但家里还没做过的菜，之后可以把它变成正式菜谱。"
      >
        <div className="space-y-4 pb-2">
          <FormField label="想吃什么">
            <input
              className={inputClass}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setFormError(null);
              }}
              placeholder="比如：糖醋排骨"
              maxLength={60}
            />
          </FormField>
          <FormField label="备注" hint="选填，比如口味、在哪吃过">
            <textarea
              className={textareaClass}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="想吃酸甜口的，小时候在奶奶家吃过。"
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
              loading={createWish.isPending}
              onClick={handleCreate}
              icon={<Plus className="h-4 w-4" />}
            >
              放进想吃清单
            </Button>
            <Button block variant="ghost" onClick={() => setSheetOpen(false)}>
              先不写了
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
