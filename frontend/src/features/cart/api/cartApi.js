import apiClient from '@/lib/axios';

export const cartApi = {
  getCart: async () => {
    const { data } = await apiClient.get('/cart');
    return data.data;
  },
  addItem: async ({ productId, quantity = 1 }) => {
    const { data } = await apiClient.post('/cart/items', { productId, quantity });
    return data.data;
  },
  updateItem: async ({ productId, quantity }) => {
    const { data } = await apiClient.patch(`/cart/items/${productId}`, { quantity });
    return data.data;
  },
  removeItem: async (productId) => {
    const { data } = await apiClient.delete(`/cart/items/${productId}`);
    return data.data;
  },
  mergeGuestCart: async (items) => {
    const { data } = await apiClient.post('/cart/merge', { items });
    return data.data;
  },
  clearCart: async () => {
    const { data } = await apiClient.delete('/cart');
    return data.data;
  }
};
