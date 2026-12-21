import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Button, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { formatCurrency, getErrorMessage } from '@/lib/formatters';
import { useCart } from '../hooks/useCart';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=240&q=80';

export default function CartPage() {
  const { cart, isAuthenticated, isLoading, isError, error, refetch, updateQuantity, removeItem } =
    useCart();

  if (isLoading) {
    return (
      <section className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </section>
    );
  }

  if (isError) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <ErrorState
          message={getErrorMessage(error, 'Failed to load your cart')}
          onRetry={() => refetch()}
        />
      </section>
    );
  }

  if (cart.items.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Your shopping cart is empty"
          description="Looks like you haven't added anything yet. Browse our catalog to find your next favorite item."
          action={
            <Link to="/products">
              <Button>Explore products</Button>
            </Link>
          }
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold tracking-tight text-stone-900">
        Shopping cart ({cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'})
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
          {cart.items.map((item) => (
            <div key={item.productId} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
              <Link
                to={`/products/${item.product?.slug || item.productId}`}
                className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100"
              >
                <img
                  src={item.product?.images?.[0]?.url || FALLBACK_IMAGE}
                  alt={item.product?.name || 'Product'}
                  width={96}
                  height={96}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="flex flex-1 flex-col gap-1">
                <Link
                  to={`/products/${item.product?.slug || item.productId}`}
                  className="text-base font-semibold text-stone-900 hover:text-brand-600"
                >
                  {item.product?.name}
                </Link>
                <p className="text-sm text-stone-500">{formatCurrency(item.price)} each</p>
                {item.product?.stock !== undefined && (
                  <p className="text-xs text-stone-400">{item.product.stock} in stock</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <span className="text-base font-bold text-stone-900">
                  {formatCurrency(item.lineTotal)}
                </span>

                <div className="flex items-center gap-2">
                  <div className="inline-flex h-9 items-center rounded-lg border border-stone-300">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${item.product?.name}`}
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="flex h-full w-8 items-center justify-center hover:bg-stone-100 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${item.product?.name}`}
                      disabled={item.quantity >= (item.product?.stock ?? Infinity)}
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="flex h-full w-8 items-center justify-center hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label={`Remove ${item.product?.name}`}
                    onClick={() => removeItem(item.productId)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="h-fit rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-stone-900">Order summary</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between text-stone-600">
              <dt>Subtotal</dt>
              <dd className="font-medium text-stone-900">{formatCurrency(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-stone-600">
              <dt>Shipping</dt>
              <dd className="font-medium text-stone-900">
                {cart.shipping === 0 ? 'Free' : formatCurrency(cart.shipping)}
              </dd>
            </div>
            {cart.shipping > 0 && (
              <p className="text-xs text-stone-500">
                Add {formatCurrency(99900 - cart.subtotal)} more for free shipping.
              </p>
            )}
            <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-bold text-stone-900">
              <dt>Total</dt>
              <dd>{formatCurrency(cart.total)}</dd>
            </div>
          </dl>

          <Link to={isAuthenticated ? '/checkout' : '/login'} className="mt-6 block">
            <Button size="lg" className="w-full">
              {isAuthenticated ? 'Proceed to checkout' : 'Sign in to checkout'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
        </aside>
      </div>
    </section>
  );
}
