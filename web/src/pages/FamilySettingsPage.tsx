import { useState } from 'react';
import {
  Copy,
  KeyRound,
  LogOut,
  Pencil,
  RefreshCw,
  ShieldCheck,
  UserMinus,
  UsersRound,
} from 'lucide-react';
import { toast } from 'sonner';
import type { FamilyMemberDto } from '@eatmenu/shared';
import {
  useDissolveFamily,
  useFamily,
  useLeaveFamily,
  useMe,
  useRegenerateInviteCode,
  useRemoveMember,
  useRenameFamily,
  useResetMemberPassword,
} from '../api/hooks';
import { ApiError } from '../api/client';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { ErrorState } from '../components/ErrorState';
import { FormField, inputClass } from '../components/FormField';
import { PageHeader } from '../components/PageHeader';
import { PageSpinner } from '../components/Loading';
import { Sheet } from '../components/Sheet';
import { copyText } from '../lib/clipboard';
import { shortDate } from '../lib/format';

export function FamilySettingsPage() {
  const me = useMe();
  const family = useFamily();
  const renameFamily = useRenameFamily();
  const regenerateInvite = useRegenerateInviteCode();
  const resetMember = useResetMemberPassword();
  const removeMember = useRemoveMember();
  const leaveFamily = useLeaveFamily();
  const dissolveFamily = useDissolveFamily();
  const [renameOpen, setRenameOpen] = useState(false);
  const [dangerOpen, setDangerOpen] = useState(false);
  const [familyName, setFamilyName] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [resetTarget, setResetTarget] = useState<FamilyMemberDto | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<FamilyMemberDto | null>(
    null,
  );

  if (family.isPending || me.isPending) {
    return (
      <>
        <PageHeader title="家庭管理" backTo="/settings" />
        <PageSpinner label="正在打开家人列表…" />
      </>
    );
  }

  if (family.isError || !family.data) {
    return (
      <>
        <PageHeader title="家庭管理" backTo="/settings" />
        <ErrorState
          error={family.error}
          onRetry={() => void family.refetch()}
          title="家庭信息没打开"
        />
      </>
    );
  }

  const data = family.data;
  const isOwner = me.data?.family?.role === 'OWNER';
  const currentUserId = me.data?.user.id;
  const owner = data.members.find((member) => member.role === 'OWNER');

  const handleRename = async () => {
    const name = familyName.trim();
    if (!name) {
      setRenameError('家庭名称不能为空');
      return;
    }
    try {
      await renameFamily.mutateAsync({ name });
      setRenameOpen(false);
      toast.success('家庭名称已经更新');
    } catch (error) {
      setRenameError(
        error instanceof ApiError ? error.message : '保存失败',
      );
    }
  };

  const handleReset = async () => {
    if (!resetTarget) return;
    if (newPassword.length < 6) {
      setResetError('新密码至少 6 位');
      return;
    }
    try {
      await resetMember.mutateAsync({
        membershipId: resetTarget.membershipId,
        newPassword,
      });
      toast.success(`已经重置 ${resetTarget.nickname} 的密码`);
      setResetTarget(null);
      setNewPassword('');
    } catch (error) {
      setResetError(
        error instanceof ApiError ? error.message : '重置失败',
      );
    }
  };

  const handleRemove = async () => {
    if (!removeTarget) return;
    const target = removeTarget;
    setRemoveTarget(null);
    try {
      await removeMember.mutateAsync(target.membershipId);
      toast.success(`已经把 ${target.nickname} 移出家庭`);
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '移除失败',
      );
    }
  };

  const handleDanger = async () => {
    setDangerOpen(false);
    try {
      if (isOwner) {
        await dissolveFamily.mutateAsync();
        toast.success('家庭已经解散');
      } else {
        await leaveFamily.mutateAsync();
        toast.success('已经退出家庭');
      }
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '操作失败，请稍后再试',
      );
    }
  };

  const handleRegenerate = async () => {
    try {
      await regenerateInvite.mutateAsync();
      toast.success('邀请码已经更新，旧邀请码失效');
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : '更新失败',
      );
    }
  };

  return (
    <div className="animate-fade-up pb-8">
      <PageHeader
        title="家庭管理"
        subtitle={`${data.members.length} 位家人 · 由 ${owner?.nickname ?? '家人'} 创建`}
        backTo="/settings"
      />

      <section className="px-5 pt-3">
        <div className="rounded-[24px] border border-[#eadccb]/75 bg-paper p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-soft text-sage">
              <UsersRound className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-muted">家庭名称</p>
              <p className="mt-0.5 truncate text-[17px] font-semibold text-ink">
                {data.name}
              </p>
            </div>
            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  setFamilyName(data.name);
                  setRenameError(null);
                  setRenameOpen(true);
                }}
                aria-label="修改家庭名称"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5eee3] text-muted"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            创建于 {shortDate(data.createdAt.slice(0, 10))}。这个家庭里的菜谱、
            点菜和食材，只有加入的家人能看到。
          </p>
        </div>
      </section>

      <section className="px-5 pt-4">
        <div className="rounded-[24px] border border-[#dfe7d5] bg-sage-soft/80 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-[#69806b]">
                家庭邀请码
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="font-mono text-[22px] font-semibold tracking-[0.2em] text-[#3f5a44]">
                  {data.inviteCode}
                </span>
                <button
                  type="button"
                  onClick={() => void copyText(data.inviteCode)}
                  aria-label="复制邀请码"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/70 text-sage"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
            {isOwner && (
              <button
                type="button"
                onClick={() => void handleRegenerate()}
                disabled={regenerateInvite.isPending}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/70 px-2.5 py-1.5 text-[10.5px] text-[#5d7560] disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" />
                换一个
              </button>
            )}
          </div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-[#5d7560]">
            把邀请码发给家人，注册后在「创建 / 加入家庭」页面输入就能加入。
          </p>
        </div>
      </section>

      <section className="mt-5 px-5">
        <h2 className="mb-2 flex items-center gap-1.5 text-[15px] font-semibold text-ink">
          <UsersRound className="h-4 w-4 text-muted" />
          家庭成员
        </h2>
        <div className="divide-y divide-[#efe3d5] overflow-hidden rounded-[22px] border border-[#eadccb]/75 bg-paper">
          {data.members.map((member) => {
            const isSelf = member.id === currentUserId;
            return (
              <div key={member.membershipId} className="px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <Avatar
                    nickname={member.nickname}
                    color={member.avatarColor}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-[14px] font-semibold text-ink">
                        {member.nickname}
                      </p>
                      {isSelf && (
                        <span className="rounded-full bg-[#f3eadf] px-1.5 py-0.5 text-[9.5px] text-muted">
                          你
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-muted">
                      @{member.username} ·{' '}
                      {shortDate(member.joinedAt.slice(0, 10))} 加入
                    </p>
                  </div>
                  {member.role === 'OWNER' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-apricot-soft px-2 py-1 text-[10px] font-medium text-[#95602a]">
                      <ShieldCheck className="h-3 w-3" />
                      创建者
                    </span>
                  ) : (
                    <span className="text-[10px] text-muted">成员</span>
                  )}
                </div>

                {isOwner && !isSelf && member.role !== 'OWNER' && (
                  <div className="mt-2 flex items-center gap-2 pl-12">
                    <button
                      type="button"
                      onClick={() => {
                        setResetTarget(member);
                        setNewPassword('');
                        setResetError(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#f5eee3] px-2.5 py-1.5 text-[10.5px] text-[#806f60]"
                    >
                      <KeyRound className="h-3 w-3" />
                      重置密码
                    </button>
                    <button
                      type="button"
                      onClick={() => setRemoveTarget(member)}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-soft px-2.5 py-1.5 text-[10.5px] text-[#a65a45]"
                    >
                      <UserMinus className="h-3 w-3" />
                      移出家庭
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {!isOwner && (
          <p className="mt-2 text-center text-[11px] text-muted">
            只有家庭创建者可以管理成员。有需要可以找家人帮忙。
          </p>
        )}
      </section>

      <section className="mt-8 px-5">
        <h2 className="mb-2 text-[15px] font-semibold text-[#a65a45]">
          {isOwner ? '解散家庭' : '退出家庭'}
        </h2>
        <button
          type="button"
          onClick={() => setDangerOpen(true)}
          className="flex w-full items-center gap-3 rounded-[22px] border border-[#eccfc7] bg-[#fdf3ef] px-4 py-3.5 text-left transition hover:bg-[#fbeee9]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/70 text-[#a65a45]">
            <LogOut className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-medium text-[#a65a45]">
              {isOwner ? `解散「${data.name}」` : '退出这个家庭'}
            </span>
            <span className="mt-0.5 block text-[11px] leading-relaxed text-[#b07d6a]">
              {isOwner
                ? '全家的菜品、食材、照片和点菜记录会被删除，且不可恢复'
                : '你添加的菜谱会留在家庭里，之后需要重新加入才能使用'}
            </span>
          </span>
        </button>
      </section>

      <Sheet
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        title="修改家庭名称"
      >
        <div className="space-y-4 pb-2">
          <FormField label="家庭名称">
            <input
              className={inputClass}
              value={familyName}
              onChange={(event) => {
                setFamilyName(event.target.value);
                setRenameError(null);
              }}
              maxLength={40}
            />
          </FormField>
          {renameError && (
            <div className="rounded-2xl bg-brand-soft px-4 py-3 text-[13px] text-brand-deep">
              {renameError}
            </div>
          )}
          <Button
            block
            loading={renameFamily.isPending}
            onClick={handleRename}
          >
            保存
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={!!resetTarget}
        onClose={() => setResetTarget(null)}
        title={`重置 ${resetTarget?.nickname ?? ''} 的密码`}
        description="告诉对方新密码，登录后可以自己再修改。"
      >
        <div className="space-y-4 pb-2">
          <FormField label="新密码" hint="至少 6 位">
            <input
              className={inputClass}
              type="password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                setResetError(null);
              }}
              autoComplete="new-password"
            />
          </FormField>
          {resetError && (
            <div className="rounded-2xl bg-brand-soft px-4 py-3 text-[13px] text-brand-deep">
              {resetError}
            </div>
          )}
          <Button block loading={resetMember.isPending} onClick={handleReset}>
            确认重置
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        title={`把 ${removeTarget?.nickname ?? '这位家人'} 移出家庭？`}
        description="移出后，对方将看不到这个家庭的菜谱和点菜记录；账号本身仍然保留。"
      >
        <div className="space-y-2 pb-2">
          <Button block variant="danger" onClick={() => void handleRemove()}>
            确认移出
          </Button>
          <Button block variant="ghost" onClick={() => setRemoveTarget(null)}>
            先不了
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={dangerOpen}
        onClose={() => setDangerOpen(false)}
        title={isOwner ? `解散「${data.name}」？` : `退出「${data.name}」？`}
        description={
          isOwner
            ? '解散后，这个家庭的菜品、食材、菜品照片、点菜与买菜记录会全部删除，所有成员都会回到未加入状态，无法恢复。'
            : '退出后需要重新创建或加入家庭才能继续使用；你添加过的菜谱会留在家庭里。'
        }
      >
        <div className="space-y-2 pb-2">
          <Button
            block
            variant="danger"
            loading={leaveFamily.isPending || dissolveFamily.isPending}
            onClick={() => void handleDanger()}
          >
            {isOwner ? '确认解散家庭' : '确认退出'}
          </Button>
          <Button block variant="ghost" onClick={() => setDangerOpen(false)}>
            先不了
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
