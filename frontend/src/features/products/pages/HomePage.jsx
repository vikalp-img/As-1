import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { Button, ErrorState, Skeleton } from '@/components/ui';
import { addGuestItem, setCartDrawerOpen } from '@/features/cart/cartSlice';
import { getErrorMessage } from '@/lib/formatters';
import { ProductCard } from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/ProductCardSkeleton';
import { useCategories, useProducts } from '../hooks/useProducts';

export default function HomePage() {
  const dispatch = useDispatch();
  const categoriesQuery = useCategories();
  const featuredQuery = useProducts({ limit: 8, sort: 'rating', page: 1 });

  const handleQuickAdd = (product) => {
    dispatch(addGuestItem({ productId: product._id, quantity: 1, product }));
    dispatch(setCartDrawerOpen(true));
    toast.success(`Added ${product.name} to cart`);
  };

  return (
    <div className="space-y-14 pb-16">
      <section className="bg-stone-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-blue-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              New Season Essentials
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
              Thoughtfully made goods for everyday life.
            </h1>
            <p className="mt-4 text-base text-stone-300 sm:text-lg">
              Explore curated electronics, organic apparel, and modern home essentials with fast
              shipping and secure Stripe checkout.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products">
                <Button size="lg">
                  Shop catalog
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link to="/products?inStock=true&sort=price_asc">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/25 bg-transparent text-white hover:bg-white/10"
                >
                  Browse best value
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-xl border border-stone-200 bg-white p-4">
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-stone-900">Free shipping over $100</p>
              <p className="text-xs text-stone-500">Flat $9.99 delivery on smaller orders.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-stone-200 bg-white p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-stone-900">Secure Stripe payments</p>
              <p className="text-xs text-stone-500">Encrypted checkout with live order tracking.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-stone-200 bg-white p-4">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-stone-900">Verified reviews only</p>
              <p className="text-xs text-stone-500">Ratings come from real delivered orders.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-stone-900">Shop by category</h2>
            <p className="mt-1 text-sm text-stone-500">Jump straight into what you need.</p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {categoriesQuery.isLoading &&
            Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} className="h-24 w-full rounded-xl" />
            ))}
          {categoriesQuery.data?.map((category) => (
            <Link
              key={category._id}
              to={`/products?category=${category.slug}`}
              className="group flex items-center justify-between rounded-xl border border-stone-200 bg-white p-6 transition-all hover:border-brand-500 hover:shadow-sm"
            >
              <div>
                <h3 className="text-lg font-semibold text-stone-900 group-hover:text-brand-600">
                  {category.name}
                </h3>
                <p className="mt-0.5 text-xs text-stone-500">Explore collection</p>
              </div>
              <ArrowRight
                className="h-5 w-5 text-stone-400 transition-transform group-hover:translate-x-1 group-hover:text-brand-600"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-stone-900">Featured products</h2>
            <p className="mt-1 text-sm text-stone-500">Popular picks from our catalog.</p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"
          >
            View all
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6">
          {featuredQuery.isError ? (
            <ErrorState
              message={getErrorMessage(featuredQuery.error, 'Could not load featured products')}
              onRetry={() => featuredQuery.refetch()}
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featuredQuery.isLoading
                ? Array.from({ length: 8 }).map((_, idx) => <ProductCardSkeleton key={idx} />)
                : featuredQuery.data?.items?.map((product) => (
                    <ProductCard
                      key={product._id}
                      product={product}
                      onAddToCart={handleQuickAdd}
                    />
                  ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
