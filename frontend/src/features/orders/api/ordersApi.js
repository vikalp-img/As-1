import apiClient from '@/lib/axios';

export const ordersApi = {
  createOrder: async (shippingAddress) => {
    const { data } = await apiClient.post('/orders', { shippingAddress });
    return data.data;
  },
  listMyOrders: async (params = {}) => {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([, val]) => val !== undefined && val !== null && val !== '')
    );
    const { data } = await apiClient.get('/orders', { params: cleaned });
    return { items: data.data, meta: data.meta };
  },
  getOrderDetail: async (orderId) => {
    const { data } = await apiClient.get(`/orders/${orderId}`);
    return data.data;
  },
  cancelOrder: async (orderId) => {
    const { data } = await apiClient.post(`/orders/${orderId}/cancel`);
    return data.data;
  }
};
