import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import NotFoundPage from '@/components/layout/NotFoundPage';
import { Spinner } from '@/components/ui';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleGuard } from './RoleGuard';

const HomePage = lazy(() => import('@/features/products/pages/HomePage'));
const ProductListPage = lazy(() => import('@/features/products/pages/ProductListPage'));
const ProductDetailPage = lazy(() => import('@/features/products/pages/ProductDetailPage'));
const CartPage = lazy(() => import('@/features/cart/pages/CartPage'));
const CheckoutPage = lazy(() => import('@/features/checkout/pages/CheckoutPage'));
const OrderPaymentPage = lazy(() => import('@/features/checkout/pages/OrderPaymentPage'));
const OrderResultPage = lazy(() => import('@/features/checkout/pages/OrderResultPage'));
const OrdersPage = lazy(() => import('@/features/orders/pages/OrdersPage'));
const OrderDetailPage = lazy(() => import('@/features/orders/pages/OrderDetailPage'));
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
      { index: true, element: withSuspense(HomePage) },
      { path: 'products', element: withSuspense(ProductListPage) },
      { path: 'products/:slugOrId', element: withSuspense(ProductDetailPage) },
      { path: 'cart', element: withSuspense(CartPage) },
      { path: 'login', element: withSuspense(LoginPage) },
      { path: 'register', element: withSuspense(RegisterPage) },
      {
        element: <ProtectedRoute />,
        children: [
          { path: 'profile', element: withSuspense(ProfilePage) },
          { path: 'checkout', element: withSuspense(CheckoutPage) },
          { path: 'orders', element: withSuspense(OrdersPage) },
          { path: 'orders/:id', element: withSuspense(OrderDetailPage) },
          { path: 'orders/:id/pay', element: withSuspense(OrderPaymentPage) },
          { path: 'orders/:id/result', element: withSuspense(OrderResultPage) }
        ]
      },
      {
        element: <RoleGuard allowedRoles={['admin']} />,
        children: [
          {
            path: 'admin',
            element: (
              <div className="p-8 text-center text-stone-500">
                Admin panel coming in Phase 8…
              </div>
            )
          }
        ]
      },
      { path: '*', element: <NotFoundPage /> }
    ]
  }
]);

export default router;
