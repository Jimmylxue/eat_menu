import { useState } from 'react';
import {
  Carrot,
  ChevronRight,
  Copy,
  KeyRound,
  LogOut,
  Pencil,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AVATAR_COLORS } from '@eatmenu/shared';
import {
  useChangePassword,
  useFamily,
  useLogout,
  useMe,
  useUpdateProfile,
} from '../api/hooks';
import { ApiError } from '../api/client';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { FormField, inputClass } from '../components/FormField';
import { PageSpinner } from '../components/Loading';
import { Sheet } from '../components/Sheet';
import { copyText } from '../lib/clipboard';
import { cn } from '../lib/cn';

export function SettingsPage() {
  const navigate = useNavigate();
  const me = useMe();
  const family = useFamily();
  const updateProfile = useUpdateProfile();
  const changePassword = useChangePassword();
  const logout = useLogout();
  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [nickname, setNickname] = useState('');
  const [avatarColor, setAvatarColor] = useState('');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  if (me.isPending) return <PageSpinner label="正在打开你的资料…" />;
  const user = me.data?.user;
  const membership = me.data?.family;

  const openProfile = () => {
    if (!user) return;
    setNickname(user.nickname);
    setAvatarColor(user.avatarColor);
    setProfileError(null);
    setProfileOpen(true);
  };

  const handleSaveProfile = async () => {
    const clean = nickname.trim();
    if (!clean) {
      setProfileError('昵称不能为空');
      return;
    }
    try {
      await updateProfile.mutateAsync({
        nickname: clean,
        avatarColor: avatarColor || undefined,
      });
      setProfileOpen(false);
      toast.success('资料已经更新');
    } catch (error) {
      setProfileError(
        error instanceof ApiError ? error.message : '保存失败',
      );
    }
  };

  const handleChangePassword = async () => {
    setPasswordError(null);
    if (newPassword.length < 6) {
      setPasswordError('新密码至少 6 位');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('两次输入的新密码不一致');
      return;
    }
    try {
      await changePassword.mutateAsync({
        currentPassword,
        newPassword,
      });
      setPasswordOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('密码已经修改');
    } catch (error) {
      setPasswordError(
        error instanceof ApiError ? error.message : '修改失败',
      );
    }
  };

  const handleLogout = async () => {
    if (!window.confirm('退出当前账号吗？')) return;
    await logout.mutateAsync();
    navigate('/login', { replace: true });
  };

  return (
    <div className="animate-fade-up pb-8">
      <header className="px-5 pt-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#b28a6e]">
          一家人的空间
        </p>
        <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-ink">
          我的
        </h1>
      </header>

      <section className="px-5 pt-5">
        <div className="rounded-[26px] border border-[#eadccb]/75 bg-paper p-4 shadow-[0_12px_28px_-24px_rgba(70,45,28,0.5)]">
          <div className="flex items-center gap-3.5">
            {user && (
              <Avatar
                nickname={user.nickname}
                color={user.avatarColor}
                size="lg"
                className="h-14 w-14 text-[20px]"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[18px] font-semibold text-ink">
                {user?.nickname}
              </p>
              <p className="mt-0.5 truncate text-[12px] text-muted">
                @{user?.username}
                {membership && (
                  <span className="ml-1.5 rounded-full bg-[#f3eadf] px-2 py-0.5 text-[10px] text-[#8a7764]">
                    {membership.role === 'OWNER' ? '家庭创建者' : '家庭成员'}
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={openProfile}
              aria-label="编辑资料"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5eee3] text-muted"
            >
              <Pencil className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <section className="px-5 pt-4">
        <div className="rounded-[26px] border border-[#dfe7d5] bg-sage-soft/80 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/75 text-sage">
              <UsersRound className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-[15px] font-semibold text-[#3f5a44]">
                  {family.data?.name ?? membership?.familyName}
                </p>
                {family.data && (
                  <span className="shrink-0 text-[10.5px] text-[#69806b]">
                    {family.data.members.length} 位家人
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#5d7560]">
                家里的菜谱和点菜记录，都只在这个家庭里可见。
              </p>
              {family.data && (
                <div className="mt-2.5 flex items-center gap-2">
                  <span className="rounded-lg bg-white/75 px-2.5 py-1 font-mono text-[12px] font-semibold tracking-[0.16em] text-[#3f5a44]">
                    {family.data.inviteCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(family.data!.inviteCode)}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/60 text-sage"
                    aria-label="复制邀请码"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-[10.5px] text-[#69806b]">
                    邀请码
                  </span>
                </div>
              )}
            </div>
          </div>
          <Link
            to="/settings/family"
            className="mt-3 flex h-10 items-center justify-center gap-1 rounded-xl bg-white/70 text-[12.5px] font-medium text-[#3f5a44] transition hover:bg-white"
          >
            家庭管理
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      <section className="mt-5 px-5">
        <div className="overflow-hidden rounded-[24px] border border-[#eadccb]/75 bg-paper px-1.5">
          <Link
            to="/ingredients"
            className="flex items-center gap-3 rounded-[20px] px-3.5 py-3.5 transition hover:bg-[#fdf7ef]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-apricot-soft text-[#b57638]">
              <Carrot className="h-4 w-4" />
            </span>
            <span className="flex-1 text-[14px] font-medium text-ink">
              食材库
            </span>
            <ChevronRight className="h-4 w-4 text-muted" />
          </Link>
          <Link
            to="/wishes"
            className="flex items-center gap-3 rounded-[20px] px-3.5 py-3.5 transition hover:bg-[#fdf7ef]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand-deep">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="flex-1 text-[14px] font-medium text-ink">
              想吃清单
            </span>
            <ChevronRight className="h-4 w-4 text-muted" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setPasswordOpen(true);
              setPasswordError(null);
            }}
            className="flex w-full items-center gap-3 rounded-[20px] px-3.5 py-3.5 text-left transition hover:bg-[#fdf7ef]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f3eadf] text-[#8a7764]">
              <KeyRound className="h-4 w-4" />
            </span>
            <span className="flex-1 text-[14px] font-medium text-ink">
              修改密码
            </span>
            <ChevronRight className="h-4 w-4 text-muted" />
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex w-full items-center gap-3 rounded-[20px] px-3.5 py-3.5 text-left transition hover:bg-[#fdf7ef]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f3eadf] text-[#a65a45]">
              <LogOut className="h-4 w-4" />
            </span>
            <span className="flex-1 text-[14px] font-medium text-[#a65a45]">
              退出登录
            </span>
          </button>
        </div>
      </section>

      <div className="mt-8 text-center text-[11px] text-[#b5a493]">
        家味 · 一家人的菜谱与点菜
      </div>

      <Sheet
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="编辑资料"
        description="家人会看到这个称呼和头像颜色。"
      >
        <div className="space-y-4 pb-2">
          <FormField label="昵称">
            <input
              className={inputClass}
              value={nickname}
              onChange={(event) => {
                setNickname(event.target.value);
                setProfileError(null);
              }}
              maxLength={20}
            />
          </FormField>
          <FormField label="头像颜色">
            <div className="flex flex-wrap gap-2.5">
              {AVATAR_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAvatarColor(color)}
                  className={cn(
                    'h-10 w-10 rounded-full border-2 transition',
                    avatarColor === color
                      ? 'border-ink/40 scale-105'
                      : 'border-transparent',
                  )}
                  style={{ backgroundColor: color }}
                  aria-label={`选择颜色 ${color}`}
                />
              ))}
            </div>
          </FormField>
          {profileError && (
            <div className="rounded-2xl bg-brand-soft px-4 py-3 text-[13px] text-brand-deep">
              {profileError}
            </div>
          )}
          <Button
            block
            loading={updateProfile.isPending}
            onClick={handleSaveProfile}
          >
            保存
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title="修改密码"
        description="修改后，当前登录状态会保留。"
      >
        <div className="space-y-4 pb-2">
          <FormField label="当前密码">
            <input
              className={inputClass}
              type="password"
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
                setPasswordError(null);
              }}
              autoComplete="current-password"
            />
          </FormField>
          <FormField label="新密码" hint="至少 6 位">
            <input
              className={inputClass}
              type="password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                setPasswordError(null);
              }}
              autoComplete="new-password"
            />
          </FormField>
          <FormField label="确认新密码">
            <input
              className={inputClass}
              type="password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setPasswordError(null);
              }}
              autoComplete="new-password"
            />
          </FormField>
          {passwordError && (
            <div className="rounded-2xl bg-brand-soft px-4 py-3 text-[13px] text-brand-deep">
              {passwordError}
            </div>
          )}
          <Button
            block
            loading={changePassword.isPending}
            onClick={handleChangePassword}
          >
            修改密码
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
