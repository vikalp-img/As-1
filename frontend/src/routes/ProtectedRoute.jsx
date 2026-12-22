import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Spinner } from '@/components/ui';
import {
  selectIsAuthBootstrapped,
  selectIsAuthenticated,
  selectIsLoggingOut
} from '@/features/auth/authSlice';

export function ProtectedRoute() {
  const isBootstrapped = useSelector(selectIsAuthBootstrapped);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isLoggingOut = useSelector(selectIsLoggingOut);
  const location = useLocation();

  if (!isBootstrapped) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={isLoggingOut ? '/' : '/login'}
        state={isLoggingOut ? undefined : { from: location }}
        replace
      />
    );
  }

  return <Outlet />;
}
