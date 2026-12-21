import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { selectCurrentUser, setUser } from '@/features/auth/authSlice';
import { CART_QUERY_KEY } from '@/features/cart/hooks/useCart';
import { getErrorMessage } from '@/lib/formatters';
import { ordersApi } from '../api/ordersApi';

export const orderKeys = {
  all: ['orders'],
  list: (params) => ['orders', 'list', params],
  detail: (id) => ['orders', 'detail', id]
};

export function useMyOrders(params = { page: 1, limit: 10 }) {
  return useQuery({
    queryKey: orderKeys.list(params),
    queryFn: () => ordersApi.listMyOrders(params)
  });
}

export function useOrderDetail(orderId) {
  return useQuery({
    queryKey: orderKeys.detail(orderId),
    queryFn: () => ordersApi.getOrderDetail(orderId),
    enabled: Boolean(orderId)
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);

  return useMutation({
    mutationFn: ordersApi.createOrder,
    onSuccess: (order) => {
      if (currentUser && order?.shippingAddress) {
        dispatch(setUser({ ...currentUser, address: order.shippingAddress }));
      }
      queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.setQueryData(orderKeys.detail(order._id), order);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to place order'));
    }
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ordersApi.cancelOrder,
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order._id), order);
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      toast.success('Order cancelled and stock restored');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Could not cancel order'));
    }
  });
}
