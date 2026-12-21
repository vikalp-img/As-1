import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { formatCurrency } from '@/lib/formatters';
import { RatingStars } from './RatingStars';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80';

export function ProductCard({ product, onAddToCart, isAdding = false }) {
  const image = product.images?.[0];
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock < 5;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition-shadow hover:shadow-md">
      <Link
        to={`/products/${product.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-stone-100"
      >
        <img
          src={image?.url || FALLBACK_IMAGE}
          alt={image?.alt || product.name}
          width={600}
          height={450}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {isOutOfStock && (
          <div className="absolute left-2.5 top-2.5">
            <Badge variant="danger">Out of stock</Badge>
          </div>
        )}
        {isLowStock && (
          <div className="absolute left-2.5 top-2.5">
            <Badge variant="warning">Only {product.stock} left</Badge>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {product.category?.name && (
          <p className="text-xs font-medium uppercase tracking-wide text-stone-400">
            {product.category.name}
          </p>
        )}
        <Link
          to={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 text-sm font-semibold text-stone-900 hover:text-brand-600"
        >
          {product.name}
        </Link>

        <RatingStars rating={product.avgRating} count={product.reviewCount} className="mt-2" />

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="text-base font-bold text-stone-900">
            {formatCurrency(product.price)}
          </span>
          <Button
            size="sm"
            variant={isOutOfStock ? 'secondary' : 'primary'}
            disabled={isOutOfStock}
            isLoading={isAdding}
            onClick={() => onAddToCart?.(product)}
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isOutOfStock ? 'Sold out' : 'Add'}</span>
          </Button>
        </div>
      </div>
    </article>
  );
}
