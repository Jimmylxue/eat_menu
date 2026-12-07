import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useLogin } from '../api/hooks';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/Button';
import { FormField, inputClass } from '../components/FormField';
import { cn } from '../lib/cn';

interface LocationState {
  from?: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError('请填写用户名和密码');
      return;
    }
    try {
      const me = await login.mutateAsync({
        username: username.trim(),
        password,
      });
      const state = location.state as LocationState | null;
      const target = me.family
        ? state?.from && state.from !== '/login'
          ? state.from
          : '/'
        : '/onboarding';
      navigate(target, { replace: true });
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : '登录失败，请稍后再试',
      );
    }
  };

  return (
    <AuthLayout
      heading="欢迎回家。"
      subheading="登进来，看看家里有什么菜，今晚想吃哪一道。"
      footer={
        <p className="text-[13px] text-muted">
          还没有账号？{' '}
          <Link
            to="/register"
            className="font-semibold text-brand underline-offset-4 hover:underline"
          >
            创建一个
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <FormField label="用户名">
          <input
            className={inputClass}
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              setError(null);
            }}
            placeholder="登录用的用户名"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="username"
          />
        </FormField>

        <FormField label="密码">
          <div className="relative">
            <input
              className={cn(inputClass, 'pr-12')}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError(null);
              }}
              placeholder="输入密码"
              autoComplete="current-password"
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

        {error && (
          <div className="rounded-2xl bg-brand-soft px-4 py-3 text-[13px] leading-relaxed text-brand-deep">
            {error}
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          block
          loading={login.isPending}
          icon={<LogIn className="h-[18px] w-[18px]" />}
        >
          登录
        </Button>
      </form>
    </AuthLayout>
  );
}
