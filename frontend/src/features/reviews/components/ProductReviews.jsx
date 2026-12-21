import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Button, ErrorState, Skeleton } from '@/components/ui';
import { selectCurrentUser, selectIsAuthenticated } from '@/features/auth/authSlice';
import { productKeys } from '@/features/products/hooks/useProducts';
import { RatingStars } from '@/features/products/components/RatingStars';
import { formatDate, getErrorMessage } from '@/lib/formatters';
import { reviewsApi } from '../api/reviewsApi';

const reviewFormSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Select a star rating').max(5),
  comment: z.string().trim().min(3, 'Write at least 3 characters').max(1000)
});

export function ProductReviews({ productId, productSlug, avgRating = 0, reviewCount = 0 }) {
  const queryClient = useQueryClient();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const currentUser = useSelector(selectCurrentUser);
  const [editingReview, setEditingReview] = useState(null);
  const [formError, setFormError] = useState('');

  const reviewsKey = ['reviews', productId];
  const reviewsQuery = useQuery({
    queryKey: reviewsKey,
    queryFn: () => reviewsApi.listByProduct(productId),
    enabled: Boolean(productId)
  });

  const form = useForm({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: { rating: 5, comment: '' }
  });

  const selectedRating = form.watch('rating');

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: reviewsKey });
    if (productSlug) queryClient.invalidateQueries({ queryKey: productKeys.detail(productSlug) });
    queryClient.invalidateQueries({ queryKey: productKeys.all });
  };

  const createMutation = useMutation({
    mutationFn: reviewsApi.create,
    onSuccess: () => {
      form.reset({ rating: 5, comment: '' });
      setFormError('');
      invalidateAll();
      toast.success('Review submitted');
    },
    onError: (error) => {
      const msg = getErrorMessage(error, 'Could not submit review');
      setFormError(msg);
      toast.error(msg);
    }
  });

  const updateMutation = useMutation({
    mutationFn: reviewsApi.update,
    onSuccess: () => {
      setEditingReview(null);
      form.reset({ rating: 5, comment: '' });
      setFormError('');
      invalidateAll();
      toast.success('Review updated');
    },
    onError: (error) => {
      const msg = getErrorMessage(error, 'Could not update review');
      setFormError(msg);
      toast.error(msg);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: reviewsApi.remove,
    onSuccess: () => {
      invalidateAll();
      toast.success('Review deleted');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Could not delete review'));
    }
  });

  const onSubmit = (values) => {
    setFormError('');
    if (editingReview) {
      updateMutation.mutate({ id: editingReview._id, ...values });
    } else {
      createMutation.mutate({ productId, ...values });
    }
  };

  const reviews = reviewsQuery.data?.items || [];
  const distribution = reviewsQuery.data?.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const totalCount = reviewsQuery.data?.meta?.total ?? reviewCount;
  const userHasReviewed = reviews.some(
    (review) => currentUser && String(review.user?._id) === String(currentUser._id)
  );

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-8">
      <div className="grid gap-8 md:grid-cols-[260px_1fr]">
        <div>
          <h2 className="text-xl font-bold text-stone-900">Customer reviews</h2>
          <div className="mt-3 flex items-center gap-3">
            <span className="text-4xl font-bold text-stone-900">
              {avgRating > 0 ? avgRating.toFixed(1) : '0.0'}
            </span>
            <div>
              <RatingStars rating={avgRating} size="lg" />
              <p className="mt-0.5 text-xs text-stone-500">
                {totalCount} verified {totalCount === 1 ? 'review' : 'reviews'}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = distribution[star] || 0;
              const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2 text-xs text-stone-600">
                  <span className="w-6">{star}★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-6 text-right text-stone-400">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          {!isAuthenticated ? (
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-600">
              <Link to="/login" className="font-medium text-brand-600 hover:underline">
                Sign in
              </Link>{' '}
              to leave a verified review after your order is delivered.
            </div>
          ) : !userHasReviewed || editingReview ? (
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-stone-900">
                  {editingReview ? 'Edit your review' : 'Write a review'}
                </h3>
                {editingReview && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingReview(null);
                      form.reset({ rating: 5, comment: '' });
                      setFormError('');
                    }}
                    className="text-xs text-stone-500 hover:text-stone-900 cursor-pointer"
                  >
                    Cancel edit
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => form.setValue('rating', star, { shouldValidate: true })}
                    aria-label={`Rate ${star} stars`}
                    className="p-0.5 cursor-pointer"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= selectedRating
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-white text-stone-300'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                placeholder="Share what you liked or disliked about this product..."
                aria-label="Review comment"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                {...form.register('comment')}
              />
              {form.formState.errors.comment && (
                <p className="text-xs text-red-600">{form.formState.errors.comment.message}</p>
              )}
              {formError && (
                <p className="text-xs text-red-600" role="alert">
                  {formError}
                </p>
              )}

              <Button
                type="submit"
                size="sm"
                isLoading={createMutation.isPending || updateMutation.isPending}
              >
                {editingReview ? 'Save changes' : 'Submit review'}
              </Button>
              <p className="text-[11px] text-stone-500">
                Only customers with a delivered order containing this product can review it.
              </p>
            </form>
          ) : null}

          {reviewsQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          ) : reviewsQuery.isError ? (
            <ErrorState
              message={getErrorMessage(reviewsQuery.error, 'Could not load reviews')}
              onRetry={() => reviewsQuery.refetch()}
            />
          ) : reviews.length === 0 ? (
            <p className="text-sm text-stone-500">
              No reviews yet. Be the first verified buyer to review this product!
            </p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {reviews.map((review) => {
                const isOwner =
                  currentUser && String(review.user?._id) === String(currentUser._id);
                const canDelete = isOwner || currentUser?.role === 'admin';

                return (
                  <li key={review._id} className="py-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-stone-900">
                            {review.user?.name || 'Verified buyer'}
                          </span>
                          <RatingStars rating={review.rating} />
                        </div>
                        <p className="mt-0.5 text-xs text-stone-400">
                          {formatDate(review.createdAt)}
                        </p>
                      </div>

                      {(isOwner || canDelete) && (
                        <div className="flex items-center gap-1">
                          {isOwner && (
                            <button
                              type="button"
                              aria-label="Edit review"
                              onClick={() => {
                                setEditingReview(review);
                                form.reset({ rating: review.rating, comment: review.comment });
                                setFormError('');
                              }}
                              className="rounded p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              aria-label="Delete review"
                              onClick={() => {
                                if (window.confirm('Delete this review?')) {
                                  deleteMutation.mutate(review._id);
                                }
                              }}
                              className="rounded p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-stone-700">{review.comment}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
