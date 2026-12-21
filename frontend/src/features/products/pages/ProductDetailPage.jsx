import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingCart } from 'lucide-react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { Badge, Button, ErrorState, Skeleton } from '@/components/ui';
import { addGuestItem, setCartDrawerOpen } from '@/features/cart/cartSlice';
import { formatCurrency, getErrorMessage } from '@/lib/formatters';
import { ProductCard } from '../components/ProductCard';
import { RatingStars } from '../components/RatingStars';
import { useProductDetail } from '../hooks/useProducts';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80';

export default function ProductDetailPage() {
  const { slugOrId } = useParams();
  const dispatch = useDispatch();
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const detailQuery = useProductDetail(slugOrId);

  if (detailQuery.isLoading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2">
          <Skeleton className="aspect-square w-full rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>
      </section>
    );
  }

  if (detailQuery.isError) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <ErrorState
          title="Product not available"
          message={getErrorMessage(detailQuery.error, 'We could not find this product.')}
          onRetry={() => detailQuery.refetch()}
        />
      </section>
    );
  }

  const { product, relatedProducts = [] } = detailQuery.data || {};
  if (!product) return null;

  const images = product.images?.length ? product.images : [{ url: FALLBACK_IMAGE, alt: product.name }];
  const activeImage = images[selectedImageIdx] || images[0];
  const isOutOfStock = product.stock <= 0;
  const maxQty = Math.max(1, product.stock);

  const handleAddToCart = () => {
    dispatch(addGuestItem({ productId: product._id, quantity, product }));
    dispatch(setCartDrawerOpen(true));
    toast.success(`Added ${quantity} × ${product.name}`);
  };

  return (
    <section className="mx-auto max-w-7xl space-y-14 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to catalog
      </Link>

      <div className="grid gap-10 md:grid-cols-2">
        <div className="space-y-3">
          <div className="aspect-square overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
            <img
              src={activeImage.url}
              alt={activeImage.alt || product.name}
              width={900}
              height={900}
              className="h-full w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <button
                  key={img.url}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`aspect-square overflow-hidden rounded-lg border-2 cursor-pointer ${
                    idx === selectedImageIdx ? 'border-brand-600' : 'border-transparent'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.alt || `${product.name} preview ${idx + 1}`}
                    width={200}
                    height={200}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            {product.category?.name}
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <RatingStars rating={product.avgRating} count={product.reviewCount} size="lg" />
            <span className="text-xs text-stone-400">SKU: {product.sku}</span>
          </div>

          <p className="mt-5 text-3xl font-bold text-stone-900">{formatCurrency(product.price)}</p>

          <div className="mt-3">
            {isOutOfStock ? (
              <Badge variant="danger">Out of stock</Badge>
            ) : product.stock < 5 ? (
              <Badge variant="warning">Low stock — only {product.stock} left</Badge>
            ) : (
              <Badge variant="success">In stock ({product.stock} available)</Badge>
            )}
          </div>

          <p className="mt-6 text-sm leading-relaxed text-stone-600">{product.description}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="inline-flex h-11 items-center rounded-lg border border-stone-300 bg-white">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={isOutOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-full w-10 items-center justify-center text-stone-600 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={isOutOfStock || quantity >= maxQty}
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                className="flex h-full w-10 items-center justify-center text-stone-600 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button
              size="lg"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              className="flex-1 min-w-[180px]"
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              {isOutOfStock ? 'Out of stock' : 'Add to cart'}
            </Button>
          </div>
        </div>
      </div>

      {/* Reviews section will be wired to live API in Phase 7 */}
      <div className="rounded-2xl border border-stone-200 bg-white p-6">
        <h2 className="text-xl font-bold text-stone-900">Customer reviews</h2>
        <p className="mt-1 text-sm text-stone-500">
          Verified reviews from customers with delivered orders will appear here.
        </p>
      </div>

      {relatedProducts.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-stone-900">Related products</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item._id}
                product={item}
                onAddToCart={(p) => {
                  dispatch(addGuestItem({ productId: p._id, quantity: 1, product: p }));
                  dispatch(setCartDrawerOpen(true));
                  toast.success(`Added ${p.name} to cart`);
                }}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
