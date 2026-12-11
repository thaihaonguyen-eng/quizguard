import api from './axios';

export const authApi = {
  login: async (payload) => {
    const res = await api.post('/auth/login', payload);
    return res.data.data;
  },
  register: async (payload) => {
    const res = await api.post('/auth/register', payload);
    return res.data.data;
  },
  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data.data.user;
  },
};
