import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';
import { Spinner } from '@/components/ui';
import { selectCurrentUser, selectIsAuthBootstrapped } from '@/features/auth/authSlice';

export function RoleGuard({ allowedRoles = [] }) {
  const isBootstrapped = useSelector(selectIsAuthBootstrapped);
  const user = useSelector(selectCurrentUser);

  if (!isBootstrapped) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
