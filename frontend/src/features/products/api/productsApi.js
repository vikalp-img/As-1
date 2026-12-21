import apiClient from '@/lib/axios';

export const productsApi = {
  listCategories: async () => {
    const { data } = await apiClient.get('/categories');
    return data.data;
  },
  listProducts: async (params = {}) => {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([, val]) => val !== undefined && val !== null && val !== '')
    );
    const { data } = await apiClient.get('/products', { params: cleaned });
    return { items: data.data, meta: data.meta };
  },
  getProductDetail: async (slugOrId) => {
    const { data } = await apiClient.get(`/products/${slugOrId}`);
    return data.data;
  }
};
