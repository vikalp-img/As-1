import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import { cartApi } from '@/features/cart/api/cartApi';
import { clearGuestCart, selectGuestCartItems } from '@/features/cart/cartSlice';
import { CART_QUERY_KEY } from '@/features/cart/hooks/useCart';
import { authApi } from '../api/authApi';
import { clearCredentials, setCredentials } from '../authSlice';

/**
 * Silently restores session from the httpOnly refresh cookie on app boot.
 * Runs once per mount lifecycle without discarding the response under React 19 StrictMode.
 */
export function AuthBootstrap({ children }) {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const guestItems = useSelector(selectGuestCartItems);
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (attemptedRef.current) return;
    attemptedRef.current = true;

    const snapshotGuestItems = guestItems;

    authApi
      .refresh()
      .then(async (session) => {
        dispatch(setCredentials({ accessToken: session.accessToken, user: session.user }));

        if (snapshotGuestItems.length > 0) {
          try {
            const merged = await cartApi.mergeGuestCart(
              snapshotGuestItems.map(({ productId, quantity }) => ({ productId, quantity }))
            );
            queryClient.setQueryData(CART_QUERY_KEY, merged);
            dispatch(clearGuestCart());
          } catch {
            // Keep guest cart if merge fails transiently
          }
        }
      })
      .catch(() => {
        dispatch(clearCredentials());
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, queryClient]);

  return children;
}
