import apiClient from '@/lib/axios';

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, val]) => val !== undefined && val !== null && val !== '')
  );

export const adminApi = {
  getStats: async () => {
    const { data } = await apiClient.get('/admin/stats');
    return data.data;
  },
  listOrders: async (params = {}) => {
    const { data } = await apiClient.get('/admin/orders', { params: cleanParams(params) });
    return { items: data.data, meta: data.meta };
  },
  updateOrderStatus: async ({ id, status }) => {
    const { data } = await apiClient.patch(`/admin/orders/${id}/status`, { status });
    return data.data;
  },
  listProducts: async (params = {}) => {
    const { data } = await apiClient.get('/admin/products', { params: cleanParams(params) });
    return { items: data.data, meta: data.meta };
  },
  createProduct: async (formData) => {
    const { data } = await apiClient.post('/admin/products', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return data.data;
  },
  updateProduct: async ({ id, formData }) => {
    const { data } = await apiClient.patch(`/admin/products/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return data.data;
  },
  restockProduct: async ({ id, stock }) => {
    const { data } = await apiClient.patch(`/admin/products/${id}/stock`, { stock });
    return data.data;
  },
  deleteProduct: async (id) => {
    const { data } = await apiClient.delete(`/admin/products/${id}`);
    return data;
  },
  listUsers: async (params = {}) => {
    const { data } = await apiClient.get('/admin/users', { params: cleanParams(params) });
    return { items: data.data, meta: data.meta };
  },
  updateUserStatus: async ({ id, isActive }) => {
    const { data } = await apiClient.patch(`/admin/users/${id}/status`, { isActive });
    return data.data;
  },
  listReviews: async (params = {}) => {
    const { data } = await apiClient.get('/admin/reviews', { params: cleanParams(params) });
    return { items: data.data, meta: data.meta };
  },
  deleteReview: async (id) => {
    const { data } = await apiClient.delete(`/reviews/${id}`);
    return data;
  }
};
