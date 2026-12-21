import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';
import { selectIsAdmin } from '@/features/auth/authSlice';

/**
 * Keeps admin accounts inside the dedicated Admin Console instead of showing
 * customer-facing storefront pages (Home, Products, Cart, Orders).
 */
export function StorefrontGuard() {
  const isAdmin = useSelector(selectIsAdmin);

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
}
