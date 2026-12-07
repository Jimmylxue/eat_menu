import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useRegister } from '../api/hooks';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/Button';
import { FormField, inputClass } from '../components/FormField';
import { cn } from '../lib/cn';

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,24}$/;

export function RegisterPage() {
  const navigate = useNavigate();
  const register = useRegister();
  const [nickname, setNickname] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const cleanNickname = nickname.trim();
    const cleanUsername = username.trim();

    if (!cleanNickname) {
      setError('给自己起一个家人称呼吧');
      return;
    }
    if (!USERNAME_PATTERN.test(cleanUsername)) {
      setError('用户名需为 3-24 位字母、数字或下划线');
      return;
    }
    if (password.length < 6) {
      setError('密码至少 6 位');
      return;
    }
    if (password !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }

    try {
      await register.mutateAsync({
        nickname: cleanNickname,
        username: cleanUsername,
        password,
      });
      navigate('/onboarding', { replace: true });
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : '注册失败，请稍后再试',
      );
    }
  };

  return (
    <AuthLayout
      heading="先给自己留个位置。"
      subheading="注册后创建家庭，或输入家人发来的邀请码，就能一起用这份菜单。"
      footer={
        <p className="text-[13px] text-muted">
          已经有账号了？{' '}
          <Link
            to="/login"
            className="font-semibold text-brand underline-offset-4 hover:underline"
          >
            去登录
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4.5">
        <FormField label="家人怎么称呼你">
          <input
            className={inputClass}
            value={nickname}
            onChange={(event) => {
              setNickname(event.target.value);
              setError(null);
            }}
            placeholder="比如：阿明、小芳"
            maxLength={20}
            autoComplete="nickname"
          />
        </FormField>

        <FormField
          label="用户名"
          hint="登录用，3-24 位字母、数字或下划线"
        >
          <input
            className={inputClass}
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              setError(null);
            }}
            placeholder="比如：jimmy"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="username"
            maxLength={24}
          />
        </FormField>

        <FormField label="密码" hint="至少 6 位">
          <div className="relative">
            <input
              className={cn(inputClass, 'pr-12')}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError(null);
              }}
              placeholder="设置密码"
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? '隐藏密码' : '显示密码'}
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-black/[0.04]"
            >
              {showPassword ? (
                <EyeOff className="h-[18px] w-[18px]" />
              ) : (
                <Eye className="h-[18px] w-[18px]" />
              )}
            </button>
          </div>
        </FormField>

        <FormField label="确认密码">
          <input
            className={inputClass}
            type={showPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setError(null);
            }}
            placeholder="再输入一次密码"
            autoComplete="new-password"
          />
        </FormField>

        {error && (
          <div className="rounded-2xl bg-brand-soft px-4 py-3 text-[13px] leading-relaxed text-brand-deep">
            {error}
          </div>
        )}

        <div className="pt-1">
          <Button
            type="submit"
            size="lg"
            block
            loading={register.isPending}
            icon={<UserPlus className="h-[18px] w-[18px]" />}
          >
            注册
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
