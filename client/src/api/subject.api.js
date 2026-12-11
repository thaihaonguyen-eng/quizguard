import api from './axios';

export const subjectApi = {
  list: async () => {
    const res = await api.get('/subjects');
    return res.data.data;
  },
  create: async (payload) => {
    const res = await api.post('/subjects', payload);
    return res.data.data;
  },
  update: async (id, payload) => {
    const res = await api.put(`/subjects/${id}`, payload);
    return res.data.data;
  },
  remove: async (id) => {
    const res = await api.delete(`/subjects/${id}`);
    return res.data.data;
  },
};
