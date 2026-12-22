import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';
import { Spinner } from '@/components/ui';
import {
  selectCurrentUser,
  selectIsAuthBootstrapped,
  selectIsLoggingOut
} from '@/features/auth/authSlice';

export function RoleGuard({ allowedRoles = [] }) {
  const isBootstrapped = useSelector(selectIsAuthBootstrapped);
  const user = useSelector(selectCurrentUser);
  const isLoggingOut = useSelector(selectIsLoggingOut);

  if (!isBootstrapped) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={isLoggingOut ? '/' : '/login'} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
