import { useQuery } from '@tanstack/react-query';
import { productsApi } from '../api/productsApi';

export const productKeys = {
  all: ['products'],
  list: (params) => ['products', 'list', params],
  detail: (slugOrId) => ['products', 'detail', slugOrId],
  categories: ['categories']
};

export function useCategories() {
  return useQuery({
    queryKey: productKeys.categories,
    queryFn: productsApi.listCategories,
    staleTime: 10 * 60 * 1000
  });
}

export function useProducts(params) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => productsApi.listProducts(params),
    placeholderData: (prev) => prev
  });
}

export function useProductDetail(slugOrId) {
  return useQuery({
    queryKey: productKeys.detail(slugOrId),
    queryFn: () => productsApi.getProductDetail(slugOrId),
    enabled: Boolean(slugOrId)
  });
}
