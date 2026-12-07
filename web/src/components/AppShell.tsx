import { Outlet } from 'react-router-dom';
import { BottomNav } from './BottomNav';

export function AppShell() {
  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[480px] overflow-x-hidden bg-cream pt-[env(safe-area-inset-top)] shadow-[0_0_60px_rgba(70,45,28,0.16)] sm:border-x sm:border-[#e7d7c4]">
      <main className="min-h-dvh pb-[calc(78px+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
