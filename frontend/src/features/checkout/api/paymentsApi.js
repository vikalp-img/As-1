import apiClient from '@/lib/axios';

export const paymentsApi = {
  createPaymentIntent: async (orderId) => {
    const { data } = await apiClient.post('/payments/create-intent', { orderId });
    return data.data;
  },
  verifyPayment: async (orderId) => {
    const { data } = await apiClient.post('/payments/verify', { orderId });
    return data.data;
  }
};
