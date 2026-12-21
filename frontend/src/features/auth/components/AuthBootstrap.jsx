import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import { cartApi } from '@/features/cart/api/cartApi';
import { clearGuestCart, selectGuestCartItems } from '@/features/cart/cartSlice';
import { CART_QUERY_KEY } from '@/features/cart/hooks/useCart';
import { authApi } from '../api/authApi';
import { clearCredentials, setCredentials } from '../authSlice';

export function AuthBootstrap({ children }) {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const guestItems = useSelector(selectGuestCartItems);
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (attemptedRef.current) return;
    attemptedRef.current = true;

    let active = true;
    authApi
      .refresh()
      .then(async (session) => {
        if (!active) return;
        dispatch(setCredentials({ accessToken: session.accessToken, user: session.user }));

        if (guestItems.length > 0) {
          try {
            const merged = await cartApi.mergeGuestCart(
              guestItems.map(({ productId, quantity }) => ({ productId, quantity }))
            );
            queryClient.setQueryData(CART_QUERY_KEY, merged);
            dispatch(clearGuestCart());
          } catch {
            // Keep guest cart if merge fails transiently
          }
        }
      })
      .catch(() => {
        if (!active) return;
        dispatch(clearCredentials());
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, queryClient]);

  return children;
}
