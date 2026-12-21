import { Star } from 'lucide-react';
import { cn } from '@/lib/cn';

export function RatingStars({ rating = 0, count, size = 'sm', className }) {
  const safeRating = Math.max(0, Math.min(5, Number(rating) || 0));
  const iconSize = size === 'lg' ? 'h-5 w-5' : 'h-3.5 w-3.5';

  return (
    <div
      className={cn('inline-flex items-center gap-1', className)}
      aria-label={`Rated ${safeRating.toFixed(1)} out of 5${count !== undefined ? ` from ${count} reviews` : ''}`}
    >
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              iconSize,
              star <= Math.round(safeRating)
                ? 'fill-amber-400 text-amber-400'
                : 'fill-stone-100 text-stone-300'
            )}
            aria-hidden="true"
          />
        ))}
      </div>
      {count !== undefined && (
        <span className="text-xs text-stone-500">
          {safeRating > 0 ? safeRating.toFixed(1) : 'New'} ({count})
        </span>
      )}
    </div>
  );
}
