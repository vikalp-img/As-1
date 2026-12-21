import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui';
import { formatCurrency } from '@/lib/formatters';
import { selectIsCartDrawerOpen, setCartDrawerOpen } from '../cartSlice';
import { useCart } from '../hooks/useCart';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=200&q=80';

export function CartDrawer() {
  const dispatch = useDispatch();
  const isOpen = useSelector(selectIsCartDrawerOpen);
  const { cart, isAuthenticated, updateQuantity, removeItem } = useCart();

  const close = () => dispatch(setCartDrawerOpen(false));

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-[1px]" onClick={close} />

      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2 className="text-base font-semibold text-stone-900">
              Your cart ({cart.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close cart drawer"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-stone-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-stone-700">Your cart is empty</p>
              <p className="mt-1 text-xs text-stone-500">Add products to get started.</p>
              <Link to="/products" onClick={close} className="mt-5">
                <Button size="sm">Browse catalog</Button>
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-stone-100">
              {cart.items.map((item) => (
                <li key={item.productId} className="flex gap-3 py-4">
                  <img
                    src={item.product?.images?.[0]?.url || FALLBACK_IMAGE}
                    alt={item.product?.name || 'Product'}
                    width={64}
                    height={64}
                    className="h-16 w-16 shrink-0 rounded-lg border border-stone-200 object-cover"
                  />
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/products/${item.product?.slug || item.productId}`}
                        onClick={close}
                        className="line-clamp-2 text-sm font-medium text-stone-900 hover:text-brand-600"
                      >
                        {item.product?.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        aria-label={`Remove ${item.product?.name}`}
                        className="text-stone-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {formatCurrency(item.price)} each
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex h-8 items-center rounded-md border border-stone-200">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          className="flex h-full w-7 items-center justify-center hover:bg-stone-100 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={item.quantity >= (item.product?.stock ?? Infinity)}
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          className="flex h-full w-7 items-center justify-center hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-stone-900">
                        {formatCurrency(item.lineTotal)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="border-t border-stone-200 bg-stone-50 px-5 py-4 space-y-3">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span>{formatCurrency(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Shipping</span>
                <span>{cart.shipping === 0 ? 'Free' : formatCurrency(cart.shipping)}</span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-bold text-stone-900">
                <span>Total</span>
                <span>{formatCurrency(cart.total)}</span>
              </div>
            </div>

            {!isAuthenticated && (
              <p className="text-[11px] text-stone-500">
                Guest cart items merge automatically when you sign in.
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Link to="/cart" onClick={close}>
                <Button variant="outline" className="w-full">
                  View cart
                </Button>
              </Link>
              <Link to={isAuthenticated ? '/checkout' : '/login'} onClick={close}>
                <Button className="w-full">Checkout</Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
