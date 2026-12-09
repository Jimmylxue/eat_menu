import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { RequireAuth, RequireFamily } from './components/AuthGate';
import { AdminPage } from './pages/AdminPage';
import { DishDetailPage } from './pages/DishDetailPage';
import { DishFormPage } from './pages/DishFormPage';
import { DishesPage } from './pages/DishesPage';
import { FamilySettingsPage } from './pages/FamilySettingsPage';
import { HomePage } from './pages/HomePage';
import { IngredientsPage } from './pages/IngredientsPage';
import { LoginPage } from './pages/LoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { OrderPage } from './pages/OrderPage';
import { OrdersPage } from './pages/OrdersPage';
import { RandomPage } from './pages/RandomPage';
import { RegisterPage } from './pages/RegisterPage';
import { SettingsPage } from './pages/SettingsPage';
import { ShoppingPage } from './pages/ShoppingPage';
import { WishesPage } from './pages/WishesPage';

function ScrollToTop() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);
  return null;
}

export default function App() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    const handleUnauthorized = () => {
      queryClient.clear();
      navigate('/login', { replace: true });
    };
    window.addEventListener('eatmenu:unauthorized', handleUnauthorized);
    return () =>
      window.removeEventListener('eatmenu:unauthorized', handleUnauthorized);
  }, [navigate, queryClient]);

  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/admin" element={<AdminPage />} />

        <Route element={<RequireAuth />}>
          <Route path="/onboarding" element={<OnboardingPage />} />

          <Route element={<RequireFamily />}>
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="dishes" element={<DishesPage />} />
              <Route path="dishes/new" element={<DishFormPage />} />
              <Route path="dishes/:id" element={<DishDetailPage />} />
              <Route path="dishes/:id/edit" element={<DishFormPage />} />
              <Route path="order" element={<OrderPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="random" element={<RandomPage />} />
              <Route path="wishes" element={<WishesPage />} />
              <Route path="ingredients" element={<IngredientsPage />} />
              <Route path="shopping" element={<ShoppingPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route
                path="settings/family"
                element={<FamilySettingsPage />}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </>
  );
}
