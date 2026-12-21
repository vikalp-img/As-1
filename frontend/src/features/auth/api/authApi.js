import apiClient from '@/lib/axios';

export const authApi = {
  register: async (payload) => {
    const { data } = await apiClient.post('/auth/register', payload);
    return data.data;
  },
  login: async (payload) => {
    const { data } = await apiClient.post('/auth/login', payload);
    return data.data;
  },
  refresh: async () => {
    const { data } = await apiClient.post('/auth/refresh');
    return data.data;
  },
  logout: async () => {
    const { data } = await apiClient.post('/auth/logout');
    return data;
  },
  getMe: async () => {
    const { data } = await apiClient.get('/users/me');
    return data.data;
  },
  updateProfile: async (payload) => {
    const { data } = await apiClient.patch('/users/me', payload);
    return data.data;
  },
  changePassword: async (payload) => {
    const { data } = await apiClient.patch('/users/me/password', payload);
    return data;
  }
};
