import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button, Input } from '@/components/ui';
import { cartApi } from '@/features/cart/api/cartApi';
import { clearGuestCart, selectGuestCartItems } from '@/features/cart/cartSlice';
import { CART_QUERY_KEY } from '@/features/cart/hooks/useCart';
import { getErrorMessage } from '@/lib/formatters';
import { authApi } from '../api/authApi';
import { setCredentials } from '../authSlice';
import { registerFormSchema } from '../schemas';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const guestItems = useSelector(selectGuestCartItems);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' }
  });

  const onSubmit = async ({ name, email, password }) => {
    setServerError('');
    try {
      const session = await authApi.register({ name, email, password });
      dispatch(setCredentials({ accessToken: session.accessToken, user: session.user }));

      if (guestItems.length > 0) {
        try {
          const merged = await cartApi.mergeGuestCart(
            guestItems.map(({ productId, quantity }) => ({ productId, quantity }))
          );
          queryClient.setQueryData(CART_QUERY_KEY, merged);
          dispatch(clearGuestCart());
        } catch {
          // Non-blocking
        }
      }

      toast.success('Account created! Welcome to Graphketing Store.');
      navigate('/', { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error, 'Unable to create account'));
    }
  };

  return (
    <section className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Create account</h1>
          <p className="mt-1 text-sm text-stone-500">Shop faster and track every order.</p>
        </div>

        {serverError && (
          <div
            className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            role="alert"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Full name"
            autoComplete="name"
            placeholder="Alex Morgan"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="Min. 8 characters"
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <Button type="submit" isLoading={isSubmitting} className="w-full">
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-stone-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
