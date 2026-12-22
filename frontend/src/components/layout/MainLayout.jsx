import { Link, NavLink, Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ShoppingBag, Store, User, ShieldCheck, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { selectCurrentUser, selectIsAdmin } from '@/features/auth/authSlice';
import { setCartDrawerOpen } from '@/features/cart/cartSlice';
import { CartDrawer } from '@/features/cart/components/CartDrawer';
import { useCart } from '@/features/cart/hooks/useCart';
import { cn } from '@/lib/cn';
import { ScrollToTop } from './ScrollToTop';

const navLinkClass = ({ isActive }) =>
  cn(
    'text-sm font-medium transition-colors',
    isActive ? 'text-brand-600' : 'text-stone-600 hover:text-stone-900'
  );

export function MainLayout() {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const isAdmin = useSelector(selectIsAdmin);
  const { cart } = useCart();
  const cartCount = cart.itemCount || 0;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-stone-50">
      <ScrollToTop />
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-stone-900"
          >
            <Store className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <span>Graphketing</span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
            {isAdmin ? (
              <NavLink to="/admin" className={navLinkClass}>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Admin Panel
                </span>
              </NavLink>
            ) : (
              <>
                <NavLink to="/" end className={navLinkClass}>
                  Home
                </NavLink>
                <NavLink to="/products" className={navLinkClass}>
                  Products
                </NavLink>
                {user && (
                  <NavLink to="/orders" className={navLinkClass}>
                    Orders
                  </NavLink>
                )}
              </>
            )}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {!isAdmin && (
              <button
                type="button"
                onClick={() => dispatch(setCartDrawerOpen(true))}
                aria-label={`Open shopping cart${cartCount > 0 ? `, ${cartCount} item${cartCount === 1 ? '' : 's'}` : ''}`}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                {cartCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] font-semibold text-white">
                    {cartCount}
                  </span>
                )}
              </button>
            )}

            {user ? (
              <Link
                to={isAdmin ? '/admin/profile' : '/profile'}
                className="hidden items-center gap-2 rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-medium text-stone-800 hover:bg-stone-50 sm:inline-flex"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span className="max-w-[120px] truncate">{user.name}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-700 sm:inline-flex"
              >
                Sign in
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-stone-700 hover:bg-stone-100 md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            className="border-t border-stone-200 bg-white px-4 py-3 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-3">
              {isAdmin ? (
                <>
                  <NavLink
                    to="/admin"
                    className={navLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Admin Panel
                  </NavLink>
                  <NavLink
                    to="/admin/profile"
                    className={navLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Profile
                  </NavLink>
                </>
              ) : (
                <>
                  <NavLink
                    to="/"
                    end
                    className={navLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Home
                  </NavLink>
                  <NavLink
                    to="/products"
                    className={navLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Products
                  </NavLink>
                  <NavLink
                    to="/cart"
                    className={navLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Cart
                  </NavLink>
                  {user && (
                    <>
                      <NavLink
                        to="/orders"
                        className={navLinkClass}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Orders
                      </NavLink>
                      <NavLink
                        to="/profile"
                        className={navLinkClass}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Profile
                      </NavLink>
                    </>
                  )}
                </>
              )}
              {!user && (
                <NavLink
                  to="/login"
                  className="mt-1 inline-flex justify-center rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Sign in
                </NavLink>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {!isAdmin && <CartDrawer />}

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-stone-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Graphketing Mini Store. Demo e-commerce app.</p>
          <div className="flex items-center gap-4">
            <Link to="/products" className="hover:text-stone-800">
              Catalog
            </Link>
            <Link to="/cart" className="hover:text-stone-800">
              Cart
            </Link>
            <Link to="/login" className="hover:text-stone-800">
              Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
