import { useEffect, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, CreditCard, XCircle } from 'lucide-react';
import { Button, ErrorState, Skeleton } from '@/components/ui';
import { OrderStatusBadge } from '@/features/orders/components/OrderStatusBadge';
import { useOrderDetail } from '@/features/orders/hooks/useOrders';
import { formatCurrency, getErrorMessage } from '@/lib/formatters';
import { paymentsApi } from '../api/paymentsApi';

export default function OrderResultPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const orderQuery = useOrderDetail(id);
  const redirectStatus = searchParams.get('redirect_status') || searchParams.get('status');
  const verifiedOnceRef = useRef(false);

  const order = orderQuery.data;

  // Verify directly with Stripe on server as a fallback when webhook is delayed/unconfigured,
  // and poll briefly while Stripe webhook finalizes pending -> paid.
  useEffect(() => {
    if (!order || order.status !== 'pending' || redirectStatus !== 'succeeded') return;

    if (!verifiedOnceRef.current) {
      verifiedOnceRef.current = true;
      paymentsApi
        .verifyPayment(order._id)
        .then(() => orderQuery.refetch())
        .catch(() => {
          // Non-fatal: webhook polling below continues
        });
    }

    const interval = setInterval(() => {
      orderQuery.refetch();
    }, 2500);
    const timeout = setTimeout(() => clearInterval(interval), 20000);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.status, redirectStatus]);

  if (orderQuery.isLoading) {
    return (
      <section className="mx-auto max-w-xl px-4 py-16">
        <Skeleton className="h-64 w-full rounded-2xl" />
      </section>
    );
  }

  if (orderQuery.isError) {
    return (
      <section className="mx-auto max-w-xl px-4 py-16">
        <ErrorState
          message={getErrorMessage(orderQuery.error, 'Could not verify order status')}
          onRetry={() => orderQuery.refetch()}
        />
      </section>
    );
  }

  if (!order) return null;

  const isPaid = ['paid', 'shipped', 'delivered'].includes(order.status);
  const isCancelled = order.status === 'cancelled';

  return (
    <section className="mx-auto max-w-xl px-4 py-16">
      <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-stone-100">
          {isPaid ? (
            <CheckCircle2 className="h-8 w-8 text-emerald-600" aria-hidden="true" />
          ) : isCancelled ? (
            <XCircle className="h-8 w-8 text-red-600" aria-hidden="true" />
          ) : (
            <Clock className="h-8 w-8 text-amber-600" aria-hidden="true" />
          )}
        </div>

        <h1 className="mt-4 text-2xl font-bold text-stone-900">
          {isPaid
            ? 'Payment confirmed!'
            : isCancelled
              ? 'Order cancelled'
              : redirectStatus === 'succeeded'
                ? 'Confirming your payment...'
                : 'Payment pending'}
        </h1>

        <p className="mt-2 text-sm text-stone-600">
          Order <span className="font-mono font-semibold text-stone-900">{order.orderNumber}</span>{' '}
          for <strong>{formatCurrency(order.total)}</strong>
        </p>

        <div className="mt-3 flex justify-center">
          <OrderStatusBadge status={order.status} />
        </div>

        <p className="mt-4 text-xs text-stone-500">
          {isPaid
            ? 'Thank you for your order. We will update you when it ships.'
            : isCancelled
              ? 'Any reserved stock has been released back to the catalog.'
              : 'Your items remain reserved for up to 30 minutes while payment completes.'}
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {order.status === 'pending' && (
            <Link to={`/orders/${order._id}/pay`}>
              <Button>
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                Retry payment
              </Button>
            </Link>
          )}
          <Link to={`/orders/${order._id}`}>
            <Button variant={order.status === 'pending' ? 'outline' : 'primary'}>
              View order details
            </Button>
          </Link>
          <Link to="/products">
            <Button variant="ghost">Continue shopping</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
