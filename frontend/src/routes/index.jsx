import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import NotFoundPage from '@/components/layout/NotFoundPage';
import { Spinner } from '@/components/ui';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleGuard } from './RoleGuard';

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/features/auth/pages/RegisterPage'));
const ProfilePage = lazy(() => import('@/features/auth/pages/ProfilePage'));

const withSuspense = (Component) => (
  <Suspense
    fallback={
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    }
  >
    <Component />
  </Suspense>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: withSuspense(() => <div className="p-8 text-center text-stone-500">Storefront loading in Phase 3…</div>) },
      { path: 'login', element: withSuspense(LoginPage) },
      { path: 'register', element: withSuspense(RegisterPage) },
      {
        element: <ProtectedRoute />,
        children: [{ path: 'profile', element: withSuspense(ProfilePage) }]
      },
      {
        element: <RoleGuard allowedRoles={['admin']} />,
        children: [
          {
            path: 'admin',
            element: withSuspense(() => <div className="p-8 text-center text-stone-500">Admin panel loading in Phase 8…</div>)
          }
        ]
      },
      { path: '*', element: <NotFoundPage /> }
    ]
  }
]);

export default router;
