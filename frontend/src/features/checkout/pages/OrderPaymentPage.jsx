import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { AlertCircle, ArrowLeft, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, ErrorState, Skeleton } from '@/components/ui';
import { useOrderDetail } from '@/features/orders/hooks/useOrders';
import { clientEnv } from '@/lib/env';
import { formatCurrency, getErrorMessage } from '@/lib/formatters';
import { paymentsApi } from '../api/paymentsApi';

function PaymentForm({ orderId, totalCents }) {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setErrorMessage('');

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/orders/${orderId}/result`
      },
      redirect: 'if_required'
    });

    if (error) {
      setErrorMessage(error.message || 'Payment failed. Please try again.');
      toast.error(error.message || 'Payment failed');
      setSubmitting(false);
      return;
    }

    if (paymentIntent?.status === 'succeeded' || paymentIntent?.status === 'processing') {
      toast.success('Payment submitted! Confirming your order...');
      navigate(`/orders/${orderId}/result?status=succeeded`, { replace: true });
      return;
    }

    navigate(`/orders/${orderId}/result`, { replace: true });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <PaymentElement />

      {errorMessage && (
        <div
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <Button type="submit" size="lg" isLoading={submitting} disabled={!stripe} className="w-full">
        <Lock className="h-4 w-4" aria-hidden="true" />
        Pay {formatCurrency(totalCents)}
      </Button>
      <p className="text-center text-xs text-stone-500">
        Stripe test mode · Order status updates automatically via signed webhook.
      </p>
    </form>
  );
}

export default function OrderPaymentPage() {
  const { id } = useParams();
  const orderQuery = useOrderDetail(id);
  const [clientSecret, setClientSecret] = useState('');
  const [intentError, setIntentError] = useState('');
  const [creatingIntent, setCreatingIntent] = useState(false);

  const hasStripeKey =
    Boolean(clientEnv.STRIPE_PUBLISHABLE_KEY) &&
    !clientEnv.STRIPE_PUBLISHABLE_KEY.includes('replace_with');

  const stripePromise = useMemo(
    () => (hasStripeKey ? loadStripe(clientEnv.STRIPE_PUBLISHABLE_KEY) : null),
    [hasStripeKey]
  );

  const order = orderQuery.data;

  useEffect(() => {
    if (!order || order.status !== 'pending' || !hasStripeKey || clientSecret) return;

    let active = true;
    setCreatingIntent(true);
    setIntentError('');

    paymentsApi
      .createPaymentIntent(order._id)
      .then((res) => {
        if (!active) return;
        setClientSecret(res.clientSecret);
      })
      .catch((error) => {
        if (!active) return;
        setIntentError(getErrorMessage(error, 'Unable to initialize Stripe payment'));
      })
      .finally(() => {
        if (active) setCreatingIntent(false);
      });

    return () => {
      active = false;
    };
  }, [order, hasStripeKey, clientSecret]);

  if (orderQuery.isLoading) {
    return (
      <section className="mx-auto max-w-2xl space-y-4 px-4 py-12">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </section>
    );
  }

  if (orderQuery.isError) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16">
        <ErrorState
          message={getErrorMessage(orderQuery.error, 'Could not load order')}
          onRetry={() => orderQuery.refetch()}
        />
      </section>
    );
  }

  if (!order) return null;

  if (order.status !== 'pending') {
    return (
      <section className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-stone-900">Order is {order.status}</h1>
        <p className="mt-2 text-sm text-stone-600">
          This order no longer requires payment.
        </p>
        <Link to={`/orders/${order._id}`} className="mt-6 inline-block">
          <Button>View order details</Button>
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6 px-4 py-10">
      <Link
        to={`/orders/${order._id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to order
      </Link>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-4">
          <div>
            <h1 className="text-xl font-bold text-stone-900">3. Complete payment</h1>
            <p className="font-mono text-xs text-stone-500">Order {order.orderNumber}</p>
          </div>
          <span className="text-xl font-bold text-stone-900">{formatCurrency(order.total)}</span>
        </div>

        <div className="mt-6">
          {!hasStripeKey ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <p className="font-semibold">Stripe test key not configured yet</p>
              <p className="mt-1 text-xs">
                Set <code className="font-mono">VITE_STRIPE_PUBLISHABLE_KEY</code> in{' '}
                <code className="font-mono">frontend/.env</code> and{' '}
                <code className="font-mono">STRIPE_SECRET_KEY</code> /{' '}
                <code className="font-mono">STRIPE_WEBHOOK_SECRET</code> in{' '}
                <code className="font-mono">backend/.env</code> to enable card payments.
              </p>
              <div className="mt-4 flex gap-2">
                <Link to={`/orders/${order._id}/result?status=pending`}>
                  <Button size="sm" variant="outline">
                    View order status
                  </Button>
                </Link>
              </div>
            </div>
          ) : creatingIntent ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : intentError ? (
            <ErrorState
              title="Payment setup failed"
              message={intentError}
              onRetry={() => {
                setClientSecret('');
                setIntentError('');
              }}
            />
          ) : (
            clientSecret &&
            stripePromise && (
              <Elements
                stripe={stripePromise}
                options={{
                  clientSecret,
                  appearance: { theme: 'stripe' }
                }}
              >
                <PaymentForm orderId={order._id} totalCents={order.total} />
              </Elements>
            )
          )}
        </div>
      </div>
    </section>
  );
}
