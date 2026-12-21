import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CreditCard, Star } from 'lucide-react';
import { Button, ErrorState, Skeleton } from '@/components/ui';
import { RatingStars } from '@/features/products/components/RatingStars';
import { reviewsApi } from '@/features/reviews/api/reviewsApi';
import { ReviewModal } from '@/features/reviews/components/ReviewModal';
import { formatCurrency, formatDateTime, getErrorMessage } from '@/lib/formatters';
import { OrderStatusBadge } from '../components/OrderStatusBadge';
import { useCancelOrder, useOrderDetail } from '../hooks/useOrders';

export default function OrderDetailPage() {
  const { id } = useParams();
  const detailQuery = useOrderDetail(id);
  const cancelMutation = useCancelOrder();
  const [reviewTarget, setReviewTarget] = useState(null);

  const isDelivered = detailQuery.data?.status === 'delivered';
  const myReviewsQuery = useQuery({
    queryKey: ['reviews', 'me'],
    queryFn: reviewsApi.listMine,
    enabled: isDelivered
  });

  const reviewByProduct = new Map(
    (myReviewsQuery.data || []).map((review) => [String(review.product), review])
  );

  if (detailQuery.isLoading) {
    return (
      <section className="mx-auto max-w-4xl space-y-4 px-4 py-10">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </section>
    );
  }

  if (detailQuery.isError) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <ErrorState
          message={getErrorMessage(detailQuery.error, 'Could not load order details')}
          onRetry={() => detailQuery.refetch()}
        />
      </section>
    );
  }

  const order = detailQuery.data;
  if (!order) return null;

  const canCancel = ['pending', 'paid'].includes(order.status);
  const canPay = order.status === 'pending';

  return (
    <section className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to orders
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-mono text-xl font-bold text-stone-900">{order.orderNumber}</h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-xs text-stone-500">Placed {formatDateTime(order.createdAt)}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canPay && (
            <Link to={`/orders/${order._id}/pay`}>
              <Button size="sm">
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                Complete payment
              </Button>
            </Link>
          )}
          {canCancel && (
            <Button
              variant="danger"
              size="sm"
              isLoading={cancelMutation.isPending}
              onClick={() => {
                if (window.confirm('Cancel this order? Stock will be restored.')) {
                  cancelMutation.mutate(order._id);
                }
              }}
            >
              Cancel order
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_280px]">
        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <h2 className="text-base font-semibold text-stone-900">Items</h2>
          <ul className="mt-4 divide-y divide-stone-100">
            {order.items.map((item, idx) => {
              const productId = String(item.product);
              const existingReview = isDelivered ? reviewByProduct.get(productId) : null;

              return (
                <li key={`${productId}-${idx}`} className="flex flex-wrap items-center gap-4 py-3">
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.name}
                      width={56}
                      height={56}
                      className="h-14 w-14 rounded-lg border border-stone-200 object-cover"
                    />
                  )}
                  <div className="min-w-[160px] flex-1">
                    <Link
                      to={`/products/${productId}`}
                      className="text-sm font-medium text-stone-900 hover:text-brand-600"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-stone-500">
                      {formatCurrency(item.price)} × {item.quantity}
                    </p>
                    {existingReview && (
                      <div className="mt-1">
                        <RatingStars rating={existingReview.rating} />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="text-sm font-semibold text-stone-900">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                    {isDelivered && (
                      <Button
                        size="sm"
                        variant={existingReview ? 'outline' : 'primary'}
                        onClick={() =>
                          setReviewTarget({
                            product: {
                              productId,
                              name: item.name,
                              image: item.image
                            },
                            existingReview
                          })
                        }
                      >
                        <Star className="h-3.5 w-3.5" aria-hidden="true" />
                        {existingReview ? 'Edit review' : 'Add review'}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <dl className="mt-4 space-y-1.5 border-t border-stone-200 pt-4 text-sm">
            <div className="flex justify-between text-stone-600">
              <dt>Subtotal</dt>
              <dd>{formatCurrency(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-stone-600">
              <dt>Shipping</dt>
              <dd>{order.shipping === 0 ? 'Free' : formatCurrency(order.shipping)}</dd>
            </div>
            <div className="flex justify-between pt-1.5 text-base font-bold text-stone-900">
              <dt>Total</dt>
              <dd>{formatCurrency(order.total)}</dd>
            </div>
          </dl>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-stone-900">Shipping address</h2>
            <address className="mt-2 space-y-0.5 text-sm not-italic text-stone-600">
              <p className="font-medium text-stone-900">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.line1}</p>
              {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.postalCode}
              </p>
              <p>{order.shippingAddress.country}</p>
              <p className="pt-1 text-xs text-stone-500">{order.shippingAddress.phone}</p>
            </address>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5 text-xs text-stone-600 space-y-1">
            <p className="font-semibold text-stone-900">Timeline</p>
            <p>Created: {formatDateTime(order.createdAt)}</p>
            {order.paidAt && <p>Paid: {formatDateTime(order.paidAt)}</p>}
            {order.shippedAt && <p>Shipped: {formatDateTime(order.shippedAt)}</p>}
            {order.deliveredAt && <p>Delivered: {formatDateTime(order.deliveredAt)}</p>}
            {order.cancelledAt && <p>Cancelled: {formatDateTime(order.cancelledAt)}</p>}
          </div>
        </div>
      </div>

      <ReviewModal
        isOpen={Boolean(reviewTarget)}
        product={reviewTarget?.product}
        existingReview={reviewTarget?.existingReview || null}
        onClose={() => setReviewTarget(null)}
      />
    </section>
  );
}
