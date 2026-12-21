import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, LogOut, Package, ShoppingCart, Users } from 'lucide-react';
import { Button, ConfirmModal } from '@/components/ui';
import { useLogout } from '@/features/auth/hooks/useLogout';
import { cn } from '@/lib/cn';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/users', label: 'Users', icon: Users }
];

export function AdminLayout() {
  const logout = useLogout();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Admin Panel</h1>
          <p className="text-sm text-stone-500">Manage catalog, orders, inventory, and customers.</p>
        </div>

        <nav className="flex flex-wrap items-center gap-2" aria-label="Admin navigation">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-brand-600 text-white'
                      : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50'
                  )
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </NavLink>
            );
          })}
          <Button variant="outline" size="md" onClick={logout.openLogoutConfirm}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </Button>
        </nav>
      </div>

      <div className="mt-6">
        <Outlet />
      </div>

      <ConfirmModal
        isOpen={logout.isConfirmOpen}
        title="Sign out of Admin?"
        description="Are you sure you want to sign out of your admin session?"
        confirmLabel="Sign out"
        isLoading={logout.isLoggingOut}
        onConfirm={logout.confirmLogout}
        onCancel={logout.closeLogoutConfirm}
      />
    </div>
  );
}
