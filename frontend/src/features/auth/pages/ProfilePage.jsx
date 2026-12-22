import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, Shield, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, Button, ConfirmModal, Input } from '@/components/ui';
import { getErrorMessage } from '@/lib/formatters';
import { authApi } from '../api/authApi';
import { clearCredentials, selectCurrentUser, setUser } from '../authSlice';
import { useLogout } from '../hooks/useLogout';
import { changePasswordFormSchema, profileFormSchema } from '../schemas';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useSelector(selectCurrentUser);
  const logout = useLogout();
  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const profileForm = useForm({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.name || '',
      address: {
        fullName: user?.address?.fullName || '',
        phone: user?.address?.phone || '',
        line1: user?.address?.line1 || '',
        line2: user?.address?.line2 || '',
        city: user?.address?.city || '',
        state: user?.address?.state || '',
        postalCode: user?.address?.postalCode || '',
        country: user?.address?.country || ''
      }
    }
  });

  const passwordForm = useForm({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' }
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({
        name: user.name || '',
        address: {
          fullName: user.address?.fullName || '',
          phone: user.address?.phone || '',
          line1: user.address?.line1 || '',
          line2: user.address?.line2 || '',
          city: user.address?.city || '',
          state: user.address?.state || '',
          postalCode: user.address?.postalCode || '',
          country: user.address?.country || ''
        }
      });
    }
  }, [user, profileForm]);

  const handleSaveProfile = async (values) => {
    setProfileError('');
    try {
      const cleanedAddress = Object.fromEntries(
        Object.entries(values.address || {}).filter(([, val]) => val && val.trim().length > 0)
      );
      const updated = await authApi.updateProfile({
        name: values.name,
        ...(Object.keys(cleanedAddress).length ? { address: cleanedAddress } : {})
      });
      dispatch(setUser(updated));
      toast.success('Profile updated');
    } catch (error) {
      setProfileError(getErrorMessage(error, 'Failed to update profile'));
    }
  };

  const handleChangePassword = async ({ currentPassword, newPassword }) => {
    setPasswordError('');
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      passwordForm.reset();
      dispatch(clearCredentials());
      queryClient.clear();
      toast.success('Password updated. Please sign in again.');
      navigate('/login', { replace: true });
    } catch (error) {
      setPasswordError(getErrorMessage(error, 'Failed to change password'));
    }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <User className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-stone-900">{user?.name}</h1>
              <Badge variant={user?.role === 'admin' ? 'info' : 'neutral'}>{user?.role}</Badge>
            </div>
            <p className="text-sm text-stone-500">{user?.email}</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={logout.openLogoutConfirm}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign out
        </Button>
      </div>

      <ConfirmModal
        isOpen={logout.isConfirmOpen}
        title="Sign out?"
        description="Are you sure you want to sign out of your account?"
        confirmLabel="Sign out"
        isLoading={logout.isLoggingOut}
        onConfirm={logout.confirmLogout}
        onCancel={logout.closeLogoutConfirm}
      />

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-stone-900">Account & shipping address</h2>
        <p className="mt-0.5 text-sm text-stone-500">
          Used as your default address during checkout.
        </p>

        {profileError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {profileError}
          </div>
        )}

        <form
          onSubmit={profileForm.handleSubmit(handleSaveProfile)}
          className="mt-5 grid gap-4 sm:grid-cols-2"
        >
          <div className="sm:col-span-2">
            <Input
              label="Account name"
              error={profileForm.formState.errors.name?.message}
              {...profileForm.register('name')}
            />
          </div>
          <Input label="Recipient full name" {...profileForm.register('address.fullName')} />
          <Input label="Phone number" {...profileForm.register('address.phone')} />
          <div className="sm:col-span-2">
            <Input label="Address line 1" {...profileForm.register('address.line1')} />
          </div>
          <div className="sm:col-span-2">
            <Input label="Address line 2 (optional)" {...profileForm.register('address.line2')} />
          </div>
          <Input label="City" {...profileForm.register('address.city')} />
          <Input label="State / Province" {...profileForm.register('address.state')} />
          <Input label="Postal code" {...profileForm.register('address.postalCode')} />
          <Input label="Country" {...profileForm.register('address.country')} />

          <div className="sm:col-span-2 flex justify-end pt-2">
            <Button type="submit" isLoading={profileForm.formState.isSubmitting}>
              Save profile
            </Button>
          </div>
        </form>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-stone-500" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-stone-900">Change password</h2>
        </div>
        <p className="mt-0.5 text-sm text-stone-500">
          Changing your password signs you out of all active sessions.
        </p>

        {passwordError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {passwordError}
          </div>
        )}

        <form
          onSubmit={passwordForm.handleSubmit(handleChangePassword)}
          className="mt-5 grid gap-4 sm:grid-cols-3"
        >
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            error={passwordForm.formState.errors.currentPassword?.message}
            {...passwordForm.register('currentPassword')}
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            error={passwordForm.formState.errors.newPassword?.message}
            {...passwordForm.register('newPassword')}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            error={passwordForm.formState.errors.confirmPassword?.message}
            {...passwordForm.register('confirmPassword')}
          />
          <div className="sm:col-span-3 flex justify-end pt-2">
            <Button type="submit" variant="secondary" isLoading={passwordForm.formState.isSubmitting}>
              Update password
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
