import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, MessageSquare, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, ConfirmModal, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { RatingStars } from '@/features/products/components/RatingStars';
import { productKeys } from '@/features/products/hooks/useProducts';
import { formatDate, getErrorMessage } from '@/lib/formatters';
import { adminApi } from '../api/adminApi';

export default function AdminReviewsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [rating, setRating] = useState('');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const reviewsQuery = useQuery({
    queryKey: ['admin', 'reviews', { page, rating, search }],
    queryFn: () => adminApi.listReviews({ page, limit: 20, rating, search })
  });

  const deleteMutation = useMutation({
    mutationFn: adminApi.deleteReview,
    onSuccess: () => {
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      toast.success('Review deleted and product rating updated');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to delete review'));
    }
  });

  const reviews = reviewsQuery.data?.items || [];
  const meta = reviewsQuery.data?.meta;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-4">
        <div className="flex-1 min-w-[200px]">
          <label htmlFor="review-search" className="mb-1 block text-xs font-medium text-stone-600">
            Search comments
          </label>
          <input
            id="review-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search review text..."
            className="h-9 w-full rounded-lg border border-stone-300 px-3 text-sm"
          />
        </div>

        <div>
          <label htmlFor="review-rating" className="mb-1 block text-xs font-medium text-stone-600">
            Rating
          </label>
          <select
            id="review-rating"
            value={rating}
            onChange={(e) => {
              setRating(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-stone-300 bg-white px-3 text-sm"
          >
            <option value="">All ratings</option>
            <option value="5">5 stars</option>
            <option value="4">4 stars</option>
            <option value="3">3 stars</option>
            <option value="2">2 stars</option>
            <option value="1">1 star</option>
          </select>
        </div>
      </div>

      {reviewsQuery.isLoading ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : reviewsQuery.isError ? (
        <ErrorState
          message={getErrorMessage(reviewsQuery.error, 'Could not load reviews')}
          onRetry={() => reviewsQuery.refetch()}
        />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No reviews found"
          description="Customer reviews from delivered orders will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Comment</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {reviews.map((review) => {
                  const product = review.product;
                  const customer = review.user;

                  return (
                    <tr key={review._id} className="hover:bg-stone-50/70">
                      <td className="px-4 py-3">
                        {product ? (
                          <Link
                            to={`/admin/products?search=${encodeURIComponent(product.name)}`}
                            className="group flex items-center gap-2.5"
                          >
                            {product.images?.[0]?.url && (
                              <img
                                src={product.images[0].url}
                                alt=""
                                width={36}
                                height={36}
                                className="h-9 w-9 shrink-0 rounded-md border border-stone-200 object-cover"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="inline-flex items-center gap-1 font-medium text-stone-900 group-hover:text-brand-600">
                                <span className="truncate max-w-[180px]">{product.name}</span>
                                <ExternalLink className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100" />
                              </p>
                              <p className="font-mono text-[11px] text-stone-400">{product.sku}</p>
                            </div>
                          </Link>
                        ) : (
                          <span className="text-xs text-stone-400">Deleted product</span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {customer ? (
                          <Link
                            to={`/admin/users?search=${encodeURIComponent(customer.email)}`}
                            className="group inline-block"
                          >
                            <p className="inline-flex items-center gap-1 font-medium text-stone-900 group-hover:text-brand-600">
                              <span>{customer.name}</span>
                              <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100" />
                            </p>
                            <p className="text-xs text-stone-500">{customer.email}</p>
                          </Link>
                        ) : (
                          <span className="text-xs text-stone-400">Unknown user</span>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <RatingStars rating={review.rating} />
                      </td>

                      <td className="px-4 py-3 max-w-xs">
                        <p className="text-sm text-stone-700 break-words">{review.comment}</p>
                      </td>

                      <td className="px-4 py-3 text-xs text-stone-500 whitespace-nowrap">
                        {formatDate(review.createdAt)}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          aria-label="Delete review"
                          onClick={() => setDeleteTarget(review)}
                          className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3">
              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasPrevPage}
                onClick={() => {
                  setPage((p) => p - 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Previous
              </Button>
              <span className="text-xs text-stone-600">
                Page {meta.page} of {meta.totalPages} ({meta.total} total)
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasNextPage}
                onClick={() => {
                  setPage((p) => p + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete review?"
        description="This will remove the review permanently and recalculate the product's average rating."
        confirmLabel="Delete review"
        icon={Trash2}
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        onCancel={() => {
          if (!deleteMutation.isPending) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
