import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  ShieldCheck,
  ShoppingCart,
  Store,
  User,
  Users,
  X
} from 'lucide-react';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { Badge, ConfirmModal } from '@/components/ui';
import { selectCurrentUser } from '@/features/auth/authSlice';
import { useLogout } from '@/features/auth/hooks/useLogout';
import { cn } from '@/lib/cn';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/profile', label: 'Profile', icon: User }
];

const PAGE_TITLES = {
  '/admin': { title: 'Dashboard', subtitle: 'Revenue overview, top sellers, and inventory alerts.' },
  '/admin/orders': { title: 'Orders', subtitle: 'Filter orders and update fulfillment status.' },
  '/admin/products': { title: 'Products', subtitle: 'Create, edit, upload images, and update stock.' },
  '/admin/reviews': { title: 'Reviews', subtitle: 'Read customer feedback and moderate reviews.' },
  '/admin/users': { title: 'Users', subtitle: 'View customers and manage account access.' },
  '/admin/profile': { title: 'Profile', subtitle: 'Update your admin profile and password.' }
};

function SidebarContent({ user, onNavigate, onLogout }) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-stone-200 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Store className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-bold text-stone-900">Graphketing</p>
            <p className="text-[11px] font-medium text-brand-600">Admin Console</p>
          </div>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin sidebar navigation">
        <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
          Manage
        </p>
        {ADMIN_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-stone-200 p-4 space-y-3">
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-stone-900">{user?.name || 'Admin'}</p>
            <p className="truncate text-xs text-stone-500">{user?.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const user = useSelector(selectCurrentUser);
  const logout = useLogout();
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const meta = PAGE_TITLES[pathname] || PAGE_TITLES['/admin'];

  return (
    <div className="flex min-h-screen bg-stone-50">
      <ScrollToTop />

      {/* Desktop fixed left sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-stone-200 lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:flex-col">
        <SidebarContent user={user} onLogout={logout.openLogoutConfirm} />
      </aside>

      {/* Mobile slide-over sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div
            className="fixed inset-0 bg-stone-900/40 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col border-r border-stone-200 shadow-xl">
            <SidebarContent
              user={user}
              onNavigate={() => setSidebarOpen(false)}
              onLogout={() => {
                setSidebarOpen(false);
                logout.openLogoutConfirm();
              }}
            />
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-stone-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-700 hover:bg-stone-100 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight text-stone-900">
                {meta.title}
              </h1>
              <p className="hidden truncate text-xs text-stone-500 sm:block">{meta.subtitle}</p>
            </div>
          </div>

          <Badge variant="info" className="shrink-0">
            Admin
          </Badge>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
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
