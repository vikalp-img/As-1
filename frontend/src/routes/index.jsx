import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import NotFoundPage from '@/components/layout/NotFoundPage';
import { AdminLayout } from '@/features/admin/components/AdminLayout';
import { Spinner } from '@/components/ui';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleGuard } from './RoleGuard';
import { StorefrontGuard } from './StorefrontGuard';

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
const AdminDashboardPage = lazy(() => import('@/features/admin/pages/AdminDashboardPage'));
const AdminOrdersPage = lazy(() => import('@/features/admin/pages/AdminOrdersPage'));
const AdminProductsPage = lazy(() => import('@/features/admin/pages/AdminProductsPage'));
const AdminReviewsPage = lazy(() => import('@/features/admin/pages/AdminReviewsPage'));
const AdminUsersPage = lazy(() => import('@/features/admin/pages/AdminUsersPage'));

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
  // Dedicated Admin Panel shell (left sidebar, no storefront nav/cart)
  {
    element: <RoleGuard allowedRoles={['admin']} />,
    children: [
      {
        path: '/admin',
        element: <AdminLayout />,
        children: [
          { index: true, element: withSuspense(AdminDashboardPage) },
          { path: 'orders', element: withSuspense(AdminOrdersPage) },
          { path: 'products', element: withSuspense(AdminProductsPage) },
          { path: 'reviews', element: withSuspense(AdminReviewsPage) },
          { path: 'users', element: withSuspense(AdminUsersPage) },
          { path: 'profile', element: withSuspense(ProfilePage) }
        ]
      }
    ]
  },

  // Customer Storefront shell
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { path: 'login', element: withSuspense(LoginPage) },
      { path: 'register', element: withSuspense(RegisterPage) },
      {
        element: <StorefrontGuard />,
        children: [
          { index: true, element: withSuspense(HomePage) },
          { path: 'products', element: withSuspense(ProductListPage) },
          { path: 'products/:slugOrId', element: withSuspense(ProductDetailPage) },
          { path: 'cart', element: withSuspense(CartPage) },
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
          }
        ]
      },
      { path: '*', element: <NotFoundPage /> }
    ]
  }
]);

export default router;
