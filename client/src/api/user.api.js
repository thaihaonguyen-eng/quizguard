import api from './axios';

export const userApi = {
  list: async (params = {}) => {
    const res = await api.get('/users', { params });
    return res.data.data;
  },
  create: async (payload) => {
    const res = await api.post('/users', payload);
    return res.data.data;
  },
  update: async (id, payload) => {
    const res = await api.patch(`/users/${id}`, payload);
    return res.data.data;
  },
  remove: async (id) => {
    const res = await api.delete(`/users/${id}`);
    return res.data.data;
  },
};
