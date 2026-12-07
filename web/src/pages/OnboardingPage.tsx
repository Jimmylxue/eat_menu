import { useEffect, useState, type FormEvent } from 'react';
import { DoorOpen, Home, LogOut, UsersRound } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import {
  useCreateFamily,
  useJoinFamily,
  useLogout,
  useMe,
} from '../api/hooks';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/Button';
import { FormField, inputClass } from '../components/FormField';
import { Segmented } from '../components/Segmented';

type Mode = 'create' | 'join';

export function OnboardingPage() {
  const navigate = useNavigate();
  const me = useMe();
  const createFamily = useCreateFamily();
  const joinFamily = useJoinFamily();
  const logout = useLogout();
  const [mode, setMode] = useState<Mode>('create');
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const hasFamily = !!me.data?.family;

  useEffect(() => {
    if (hasFamily) navigate('/', { replace: true });
  }, [hasFamily, navigate]);

  if (hasFamily) return <Navigate to="/" replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      if (mode === 'create') {
        const name = familyName.trim();
        if (!name) {
          setError('给家里的小菜单起个名字吧');
          return;
        }
        await createFamily.mutateAsync({ name });
      } else {
        const code = inviteCode.trim().toUpperCase();
        if (code.length !== 8) {
          setError('邀请码是 8 位，检查一下再试');
          return;
        }
        await joinFamily.mutateAsync({ inviteCode: code });
      }
      navigate('/', { replace: true });
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : '操作失败，请稍后再试',
      );
    }
  };

  const pending = createFamily.isPending || joinFamily.isPending;

  return (
    <AuthLayout
      heading="家里的菜单，从这里开始。"
      subheading="创建一个家庭，或加入家人已经建好的那一桌。之后全家都能添菜、点菜。"
      badge={
        me.data?.user ? (
          <span className="rounded-full bg-white/70 px-3 py-1 text-[12px] text-muted">
            {me.data.user.nickname}
          </span>
        ) : null
      }
      footer={
        <button
          type="button"
          onClick={async () => {
            await logout.mutateAsync();
            navigate('/login', { replace: true });
          }}
          className="inline-flex items-center gap-1.5 text-[12px] text-muted transition hover:text-brand"
        >
          <LogOut className="h-3.5 w-3.5" />
          退出当前账号
        </button>
      }
    >
      <Segmented
        value={mode}
        onChange={(value) => {
          setMode(value);
          setError(null);
        }}
        options={[
          { value: 'create', label: '创建家庭' },
          { value: 'join', label: '加入家庭' },
        ]}
      />

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        {mode === 'create' ? (
          <>
            <FormField
              label="家庭名称"
              hint="比如「我们家」「幸福小餐桌」，之后可以修改"
            >
              <input
                className={inputClass}
                value={familyName}
                onChange={(event) => {
                  setFamilyName(event.target.value);
                  setError(null);
                }}
                placeholder="我们家的餐桌"
                maxLength={40}
              />
            </FormField>
            <div className="flex items-start gap-2.5 rounded-2xl bg-sage-soft/70 px-4 py-3 text-[12px] leading-relaxed text-[#4c6650]">
              <Home className="mt-0.5 h-4 w-4 shrink-0" />
              创建后你会成为家庭创建者，可以邀请家人、管理成员。
            </div>
          </>
        ) : (
          <>
            <FormField
              label="邀请码"
              hint="向家人要 8 位邀请码，在「我的 - 家庭管理」里能找到"
            >
              <input
                className={inputClass}
                value={inviteCode}
                onChange={(event) => {
                  setInviteCode(
                    event.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, '')
                      .slice(0, 8),
                  );
                  setError(null);
                }}
                placeholder="比如 ABCD2345"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                maxLength={8}
              />
            </FormField>
            <div className="flex items-start gap-2.5 rounded-2xl bg-apricot-soft/80 px-4 py-3 text-[12px] leading-relaxed text-[#8a5c2a]">
              <UsersRound className="mt-0.5 h-4 w-4 shrink-0" />
              加入后你就能看到家里已经记下的所有菜，也能一起维护。
            </div>
          </>
        )}

        {error && (
          <div className="rounded-2xl bg-brand-soft px-4 py-3 text-[13px] leading-relaxed text-brand-deep">
            {error}
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          block
          loading={pending}
          icon={
            mode === 'create' ? (
              <Home className="h-[18px] w-[18px]" />
            ) : (
              <DoorOpen className="h-[18px] w-[18px]" />
            )
          }
        >
          {mode === 'create' ? '创建并进入' : '加入这个家'}
        </Button>
      </form>
    </AuthLayout>
  );
}
