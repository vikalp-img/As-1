import apiClient from '@/lib/axios';

export const reviewsApi = {
  listMine: async () => {
    const { data } = await apiClient.get('/reviews/me');
    return data.data;
  },
  listByProduct: async (productId, params = { page: 1, limit: 10 }) => {
    const { data } = await apiClient.get(`/reviews/product/${productId}`, { params });
    return { ...data.data, meta: data.meta };
  },
  create: async (payload) => {
    const { data } = await apiClient.post('/reviews', payload);
    return data.data;
  },
  update: async ({ id, ...payload }) => {
    const { data } = await apiClient.patch(`/reviews/${id}`, payload);
    return data.data;
  },
  remove: async (id) => {
    const { data } = await apiClient.delete(`/reviews/${id}`);
    return data;
  }
};
