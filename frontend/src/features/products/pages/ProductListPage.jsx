import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Button, EmptyState, ErrorState } from '@/components/ui';
import { useCart } from '@/features/cart/hooks/useCart';
import { getErrorMessage } from '@/lib/formatters';
import { ProductCard } from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/ProductCardSkeleton';
import { useCategories, useProducts } from '../hooks/useProducts';

export default function ProductListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addItem } = useCart();

  const urlSearch = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = searchParams.get('minRating') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number.parseInt(searchParams.get('page') || '1', 10) || 1;

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [minPriceInput, setMinPriceInput] = useState(minPrice ? String(Number(minPrice) / 100) : '');
  const [maxPriceInput, setMaxPriceInput] = useState(maxPrice ? String(Number(maxPrice) / 100) : '');
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Sync local input when URL changes externally (e.g., back/forward)
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined || value === null || value === '' || value === false) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    }
    if (!Object.prototype.hasOwnProperty.call(updates, 'page')) {
      next.set('page', '1');
    }
    setSearchParams(next, { replace: true });
    if (Object.prototype.hasOwnProperty.call(updates, 'page')) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Debounced 400ms search synced to URL query string
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== urlSearch) {
        updateParams({ search: searchInput.trim() });
      }
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const categoriesQuery = useCategories();
  const productsQuery = useProducts({
    page,
    limit: 12,
    search: urlSearch || undefined,
    category: category || undefined,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    minRating: minRating ? Number(minRating) : undefined,
    inStock: inStock ? 'true' : undefined,
    sort
  });

  const handleApplyPrice = (e) => {
    e.preventDefault();
    const minCents = minPriceInput !== '' ? Math.max(0, Math.round(Number(minPriceInput) * 100)) : '';
    const maxCents = maxPriceInput !== '' ? Math.max(0, Math.round(Number(maxPriceInput) * 100)) : '';
    updateParams({ minPrice: minCents, maxPrice: maxCents });
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setSearchParams({ page: '1' }, { replace: true });
  };

  const handleAddToCart = (product) => {
    addItem({ product, quantity: 1 });
  };

  const hasActiveFilters = Boolean(urlSearch || category || minPrice || maxPrice || minRating || inStock);
  const items = productsQuery.data?.items || [];
  const meta = productsQuery.data?.meta;

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-stone-900">Category</h3>
        <div className="mt-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => updateParams({ category: '' })}
            className={`rounded-md px-2.5 py-1.5 text-left text-sm cursor-pointer ${
              !category ? 'bg-brand-50 font-medium text-brand-700' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            All categories
          </button>
          {categoriesQuery.data?.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => updateParams({ category: cat.slug })}
              className={`rounded-md px-2.5 py-1.5 text-left text-sm cursor-pointer ${
                category === cat.slug
                  ? 'bg-brand-50 font-medium text-brand-700'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleApplyPrice} className="space-y-2.5">
        <h3 className="text-sm font-semibold text-stone-900">Price range (₹)</h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            id="filter-min-price"
            name="minPrice"
            type="number"
            min="0"
            step="1"
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
            placeholder="Min"
            aria-label="Minimum price in rupees"
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm"
          />
          <input
            id="filter-max-price"
            name="maxPrice"
            type="number"
            min="0"
            step="1"
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
            placeholder="Max"
            aria-label="Maximum price in rupees"
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm"
          />
        </div>
        <Button type="submit" size="sm" variant="secondary" className="w-full">
          Apply price
        </Button>
      </form>

      <div>
        <h3 className="text-sm font-semibold text-stone-900">Minimum rating</h3>
        <select
          id="filter-min-rating"
          name="minRating"
          value={minRating}
          onChange={(e) => updateParams({ minRating: e.target.value })}
          aria-label="Minimum rating"
          className="mt-2 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-sm"
        >
          <option value="">Any rating</option>
          <option value="4">4★ & up</option>
          <option value="3">3★ & up</option>
          <option value="2">2★ & up</option>
        </select>
      </div>

      <label className="flex items-center gap-2.5 text-sm text-stone-700 cursor-pointer">
        <input
          id="filter-in-stock"
          name="inStock"
          type="checkbox"
          checked={inStock}
          onChange={(e) => updateParams({ inStock: e.target.checked })}
          className="h-4 w-4 rounded border-stone-300 text-brand-600"
        />
        In stock only
      </label>

      {hasActiveFilters && (
        <Button variant="outline" size="sm" onClick={handleClearFilters} className="w-full">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-stone-200 pb-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Products</h1>
          <p className="mt-0.5 text-sm text-stone-500">
            {meta ? `${meta.total} item${meta.total === 1 ? '' : 's'} found` : 'Loading catalog...'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              name="search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products..."
              aria-label="Search products"
              className="h-10 w-full rounded-lg border border-stone-300 bg-white pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>

          <select
            id="catalog-sort"
            name="sort"
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            aria-label="Sort products"
            className="h-10 flex-1 rounded-lg border border-stone-300 bg-white px-3 text-sm sm:flex-none"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>

          <Button
            variant="outline"
            size="md"
            className="lg:hidden"
            onClick={() => setFiltersOpen((prev) => !prev)}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
          </Button>
        </div>
      </div>

      {filtersOpen && (
        <div className="mt-4 rounded-xl border border-stone-200 bg-white p-4 lg:hidden">
          {filterPanel}
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-xl border border-stone-200 bg-white p-5">
            {filterPanel}
          </div>
        </aside>

        <div>
          {productsQuery.isError ? (
            <ErrorState
              message={getErrorMessage(productsQuery.error, 'Could not load products')}
              onRetry={() => productsQuery.refetch()}
            />
          ) : productsQuery.isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No matching products"
              description="Try adjusting your search query or clearing some filters."
              action={
                hasActiveFilters ? (
                  <Button variant="outline" onClick={handleClearFilters}>
                    Reset filters
                  </Button>
                ) : null
              }
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>

              {meta && meta.totalPages > 1 && (
                <nav
                  className="mt-8 flex items-center justify-between border-t border-stone-200 pt-6"
                  aria-label="Pagination"
                >
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!meta.hasPrevPage}
                    onClick={() => updateParams({ page: meta.page - 1 })}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-stone-600">
                    Page <strong>{meta.page}</strong> of <strong>{meta.totalPages}</strong>
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!meta.hasNextPage}
                    onClick={() => updateParams({ page: meta.page + 1 })}
                  >
                    Next
                  </Button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
