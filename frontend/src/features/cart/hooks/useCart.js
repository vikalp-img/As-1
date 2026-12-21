import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { selectIsAuthenticated } from '@/features/auth/authSlice';
import { getErrorMessage } from '@/lib/formatters';
import { cartApi } from '../api/cartApi';
import {
  addGuestItem,
  clearGuestCart,
  removeGuestItem,
  selectGuestCartItems,
  setCartDrawerOpen,
  updateGuestItemQty
} from '../cartSlice';

export const CART_QUERY_KEY = ['cart'];
const FREE_SHIPPING_THRESHOLD_CENTS = 99900;
const SHIPPING_FEE_CENTS = 9900;

const recomputeTotals = (items) => {
  const subtotal = items.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0);
  const shipping =
    subtotal <= 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_FEE_CENTS;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  return { subtotal, shipping, total: subtotal + shipping, itemCount };
};

const normalizeGuestCart = (guestItems) => {
  const items = guestItems
    .filter((entry) => entry.product)
    .map((entry) => {
      const price = entry.product.price || 0;
      return {
        productId: entry.productId,
        product: entry.product,
        quantity: entry.quantity,
        price,
        lineTotal: price * entry.quantity
      };
    });

  return {
    items,
    ...recomputeTotals(items)
  };
};

export function useCart() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const guestItems = useSelector(selectGuestCartItems);

  const serverCartQuery = useQuery({
    queryKey: CART_QUERY_KEY,
    queryFn: cartApi.getCart,
    enabled: isAuthenticated
  });

  const addMutation = useMutation({
    mutationFn: cartApi.addItem,
    onSuccess: (updatedCart) => {
      queryClient.setQueryData(CART_QUERY_KEY, updatedCart);
      dispatch(setCartDrawerOpen(true));
      toast.success('Added to cart');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Could not add item to cart'));
    }
  });

  const updateQtyMutation = useMutation({
    mutationFn: cartApi.updateItem,
    onMutate: async ({ productId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previous = queryClient.getQueryData(CART_QUERY_KEY);

      if (previous) {
        const nextItems =
          quantity <= 0
            ? previous.items.filter((item) => item.productId !== productId)
            : previous.items.map((item) =>
                item.productId === productId
                  ? { ...item, quantity, lineTotal: item.price * quantity }
                  : item
              );

        queryClient.setQueryData(CART_QUERY_KEY, {
          ...previous,
          items: nextItems,
          ...recomputeTotals(nextItems)
        });
      }

      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(CART_QUERY_KEY, context.previous);
      }
      toast.error(getErrorMessage(error, 'Could not update quantity'));
    },
    onSuccess: (serverCart) => {
      queryClient.setQueryData(CART_QUERY_KEY, serverCart);
    }
  });

  const removeMutation = useMutation({
    mutationFn: cartApi.removeItem,
    onMutate: async (productId) => {
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previous = queryClient.getQueryData(CART_QUERY_KEY);

      if (previous) {
        const nextItems = previous.items.filter((item) => item.productId !== productId);
        queryClient.setQueryData(CART_QUERY_KEY, {
          ...previous,
          items: nextItems,
          ...recomputeTotals(nextItems)
        });
      }

      return { previous };
    },
    onError: (error, _productId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(CART_QUERY_KEY, context.previous);
      }
      toast.error(getErrorMessage(error, 'Could not remove item'));
    },
    onSuccess: (serverCart) => {
      queryClient.setQueryData(CART_QUERY_KEY, serverCart);
      toast.success('Item removed');
    }
  });

  const cart = isAuthenticated
    ? serverCartQuery.data || { items: [], itemCount: 0, subtotal: 0, shipping: 0, total: 0 }
    : normalizeGuestCart(guestItems);

  const addItem = ({ product, quantity = 1 }) => {
    if (!product) return;
    if (isAuthenticated) {
      addMutation.mutate({ productId: product._id, quantity });
      return;
    }

    const existing = guestItems.find((entry) => entry.productId === product._id);
    const nextQty = (existing?.quantity || 0) + quantity;
    if (nextQty > product.stock) {
      toast.error(`Only ${product.stock} unit${product.stock === 1 ? '' : 's'} available in stock`);
      return;
    }

    dispatch(addGuestItem({ productId: product._id, quantity, product }));
    dispatch(setCartDrawerOpen(true));
    toast.success(`Added ${product.name} to cart`);
  };

  const updateQuantity = (productId, quantity) => {
    if (isAuthenticated) {
      updateQtyMutation.mutate({ productId, quantity });
      return;
    }

    const item = guestItems.find((entry) => entry.productId === productId);
    if (item?.product && quantity > item.product.stock) {
      toast.error(`Only ${item.product.stock} unit${item.product.stock === 1 ? '' : 's'} available`);
      return;
    }
    dispatch(updateGuestItemQty({ productId, quantity }));
  };

  const removeItem = (productId) => {
    if (isAuthenticated) {
      removeMutation.mutate(productId);
      return;
    }
    dispatch(removeGuestItem(productId));
    toast.success('Item removed');
  };

  const clearAfterGuestMerge = () => {
    dispatch(clearGuestCart());
  };

  return {
    cart,
    isAuthenticated,
    isLoading: isAuthenticated && serverCartQuery.isLoading,
    isError: isAuthenticated && serverCartQuery.isError,
    error: serverCartQuery.error,
    refetch: serverCartQuery.refetch,
    isAdding: addMutation.isPending,
    isUpdating: updateQtyMutation.isPending || removeMutation.isPending,
    addItem,
    updateQuantity,
    removeItem,
    clearAfterGuestMerge
  };
}
