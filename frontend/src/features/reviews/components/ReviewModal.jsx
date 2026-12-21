import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Star, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui';
import { productKeys } from '@/features/products/hooks/useProducts';
import { getErrorMessage } from '@/lib/formatters';
import { reviewsApi } from '../api/reviewsApi';

const reviewModalSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Select a star rating').max(5),
  comment: z.string().trim().min(3, 'Write at least 3 characters').max(1000)
});

export function ReviewModal({ isOpen, product, existingReview = null, onClose }) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState('');
  const isEditing = Boolean(existingReview);

  const form = useForm({
    resolver: zodResolver(reviewModalSchema),
    defaultValues: {
      rating: existingReview?.rating || 5,
      comment: existingReview?.comment || ''
    }
  });

  useEffect(() => {
    if (!isOpen) return;
    form.reset({
      rating: existingReview?.rating || 5,
      comment: existingReview?.comment || ''
    });
    setServerError('');
  }, [isOpen, existingReview, form]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['reviews'] });
    queryClient.invalidateQueries({ queryKey: productKeys.all });
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
  };

  const submitMutation = useMutation({
    mutationFn: (values) =>
      isEditing
        ? reviewsApi.update({ id: existingReview._id, ...values })
        : reviewsApi.create({ productId: product.productId, ...values }),
    onSuccess: () => {
      invalidateAll();
      toast.success(isEditing ? 'Review updated' : 'Thank you for your review!');
      onClose?.();
    },
    onError: (error) => {
      const msg = getErrorMessage(error, 'Could not submit review');
      setServerError(msg);
      toast.error(msg);
    }
  });

  if (!isOpen || !product) return null;

  const selectedRating = form.watch('rating');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit review' : 'Write a review'}
    >
      <div
        className="fixed inset-0 bg-stone-900/50 backdrop-blur-[1px]"
        onClick={() => {
          if (!submitMutation.isPending) onClose?.();
        }}
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            {product.image && (
              <img
                src={product.image}
                alt={product.name}
                width={44}
                height={44}
                className="h-11 w-11 shrink-0 rounded-lg border border-stone-200 object-cover"
              />
            )}
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-stone-900">
                {isEditing ? 'Edit your review' : 'Write a review'}
              </h2>
              <p className="truncate text-xs text-stone-500">{product.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitMutation.isPending}
            aria-label="Close review modal"
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={form.handleSubmit((vals) => submitMutation.mutate(vals))} className="mt-4 space-y-4">
          <div>
            <span className="mb-1.5 block text-sm font-medium text-stone-700">Your rating</span>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => form.setValue('rating', star, { shouldValidate: true })}
                  aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
                  className="p-0.5 cursor-pointer"
                >
                  <Star
                    className={`h-7 w-7 transition-colors ${
                      star <= selectedRating
                        ? 'fill-amber-400 text-amber-400'
                        : 'fill-white text-stone-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            {form.formState.errors.rating && (
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.rating.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="order-review-comment" className="mb-1.5 block text-sm font-medium text-stone-700">
              Review comment
            </label>
            <textarea
              id="order-review-comment"
              rows={4}
              placeholder="How was the product quality, fit, or delivery?"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              {...form.register('comment')}
            />
            {form.formState.errors.comment && (
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.comment.message}</p>
            )}
          </div>

          {serverError && (
            <p className="text-xs text-red-600" role="alert">
              {serverError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" disabled={submitMutation.isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={submitMutation.isPending}>
              {isEditing ? 'Update review' : 'Submit review'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
