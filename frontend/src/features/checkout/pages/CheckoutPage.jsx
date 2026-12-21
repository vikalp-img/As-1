import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { z } from 'zod';
import { Check, CreditCard, MapPin, ShoppingBag } from 'lucide-react';
import { Button, EmptyState, Input } from '@/components/ui';
import { selectCurrentUser } from '@/features/auth/authSlice';
import { useCart } from '@/features/cart/hooks/useCart';
import { useCreateOrder } from '@/features/orders/hooks/useOrders';
import { formatCurrency } from '@/lib/formatters';

const shippingSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone: z.string().trim().min(5, 'Phone number is required').max(30),
  line1: z.string().trim().min(3, 'Street address is required').max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2, 'State is required').max(100),
  postalCode: z.string().trim().min(3, 'Postal code is required').max(20),
  country: z.string().trim().min(2, 'Country is required').max(100)
});

const STEPS = [
  { id: 1, label: 'Shipping', icon: MapPin },
  { id: 2, label: 'Review', icon: ShoppingBag },
  { id: 3, label: 'Payment', icon: CreditCard }
];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const { cart, isLoading } = useCart();
  const createOrderMutation = useCreateOrder();
  const [step, setStep] = useState(1);
  const [shippingData, setShippingData] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(shippingSchema),
    defaultValues: {
      fullName: user?.address?.fullName || user?.name || '',
      phone: user?.address?.phone || '',
      line1: user?.address?.line1 || '',
      line2: user?.address?.line2 || '',
      city: user?.address?.city || '',
      state: user?.address?.state || '',
      postalCode: user?.address?.postalCode || '',
      country: user?.address?.country || 'India'
    }
  });

  if (!isLoading && cart.items.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Add items to your cart before proceeding to checkout."
          action={
            <Link to="/products">
              <Button>Browse products</Button>
            </Link>
          }
        />
      </section>
    );
  }

  const handleShippingSubmit = (values) => {
    setShippingData(values);
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlaceOrder = async () => {
    if (!shippingData) return;
    try {
      const order = await createOrderMutation.mutateAsync(shippingData);
      navigate(`/orders/${order._id}/pay`, { replace: true });
    } catch {
      // Handled with toast by mutation
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold tracking-tight text-stone-900">Checkout</h1>

      <ol className="mt-6 flex items-center gap-3 sm:gap-6" aria-label="Checkout progress">
        {STEPS.map((item, idx) => {
          const Icon = item.icon;
          const isCompleted = step > item.id;
          const isActive = step === item.id;
          return (
            <li key={item.id} className="flex items-center gap-2">
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                  isCompleted
                    ? 'bg-emerald-600 text-white'
                    : isActive
                      ? 'bg-brand-600 text-white'
                      : 'bg-stone-200 text-stone-600'
                }`}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </span>
              <span
                className={`text-sm font-medium ${isActive ? 'text-stone-900' : 'text-stone-500'}`}
              >
                {item.label}
              </span>
              {idx < STEPS.length - 1 && <span className="h-px w-6 bg-stone-300 sm:w-12" />}
            </li>
          );
        })}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          {step === 1 && (
            <form onSubmit={handleSubmit(handleShippingSubmit)} className="grid gap-4 sm:grid-cols-2">
              <h2 className="sm:col-span-2 text-lg font-semibold text-stone-900">
                1. Shipping address
              </h2>
              <Input
                label="Full name"
                error={errors.fullName?.message}
                {...register('fullName')}
              />
              <Input label="Phone number" error={errors.phone?.message} {...register('phone')} />
              <div className="sm:col-span-2">
                <Input
                  label="Street address"
                  error={errors.line1?.message}
                  {...register('line1')}
                />
              </div>
              <div className="sm:col-span-2">
                <Input
                  label="Apartment / Suite (optional)"
                  error={errors.line2?.message}
                  {...register('line2')}
                />
              </div>
              <Input label="City" error={errors.city?.message} {...register('city')} />
              <Input label="State / Province" error={errors.state?.message} {...register('state')} />
              <Input
                label="Postal code"
                error={errors.postalCode?.message}
                {...register('postalCode')}
              />
              <Input label="Country" error={errors.country?.message} {...register('country')} />

              <div className="sm:col-span-2 flex justify-end pt-3">
                <Button type="submit" size="lg">
                  Continue to review
                </Button>
              </div>
            </form>
          )}

          {step === 2 && shippingData && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-stone-900">2. Review your order</h2>

              <div className="rounded-xl bg-stone-50 p-4 text-sm text-stone-700">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-stone-900">Ship to</p>
                    <p className="mt-1">{shippingData.fullName}</p>
                    <p>{shippingData.line1}</p>
                    {shippingData.line2 && <p>{shippingData.line2}</p>}
                    <p>
                      {shippingData.city}, {shippingData.state} {shippingData.postalCode}
                    </p>
                    <p>{shippingData.country}</p>
                    <p className="text-xs text-stone-500">{shippingData.phone}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                    Edit
                  </Button>
                </div>
              </div>

              <ul className="divide-y divide-stone-100">
                {cart.items.map((item) => (
                  <li key={item.productId} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-stone-900">{item.product?.name}</p>
                      <p className="text-xs text-stone-500">
                        Qty {item.quantity} × {formatCurrency(item.price)}
                      </p>
                    </div>
                    <span className="font-semibold text-stone-900">
                      {formatCurrency(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>

              <p className="text-xs text-stone-500">
                Stock is reserved atomically for 30 minutes when you continue to payment.
              </p>

              <div className="flex flex-wrap justify-between gap-3 pt-2">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button
                  size="lg"
                  isLoading={createOrderMutation.isPending}
                  onClick={handlePlaceOrder}
                >
                  Reserve stock & continue to payment
                </Button>
              </div>
            </div>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-stone-200 bg-white p-6">
          <h2 className="text-base font-semibold text-stone-900">Summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-stone-600">
              <dt>Items ({cart.itemCount})</dt>
              <dd>{formatCurrency(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-stone-600">
              <dt>Shipping</dt>
              <dd>{cart.shipping === 0 ? 'Free' : formatCurrency(cart.shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-2.5 text-base font-bold text-stone-900">
              <dt>Total</dt>
              <dd>{formatCurrency(cart.total)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </section>
  );
}
