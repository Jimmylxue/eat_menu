import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { ApiError } from '../api/client';
import { useMe } from '../api/hooks';
import { Button } from './Button';
import { Logo } from './Logo';
import { ScreenLoader } from './Loading';

export function RequireAuth() {
  const location = useLocation();
  const { data, isPending, error, refetch } = useMe();

  if (isPending) return <ScreenLoader />;

  if (error) {
    if (error instanceof ApiError && error.status === 401) {
      return (
        <Navigate
          to="/login"
          replace
          state={{ from: location.pathname }}
        />
      );
    }
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-cream px-8 text-center">
        <Logo />
        <p className="text-[14px] text-muted">
          暂时连不上家里的菜单，检查网络后再试一次。
        </p>
        <Button
          variant="outline"
          icon={<RefreshCw className="h-4 w-4" />}
          onClick={() => void refetch()}
        >
          重新加载
        </Button>
      </div>
    );
  }

  if (!data) return <ScreenLoader />;

  return <Outlet />;
}

export function RequireFamily() {
  const { data, isPending } = useMe();

  if (isPending) return <ScreenLoader />;
  if (!data?.family) return <Navigate to="/onboarding" replace />;

  return <Outlet />;
}
