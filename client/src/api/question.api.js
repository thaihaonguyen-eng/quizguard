import api from './axios';

export const questionApi = {
  list: async (params = {}) => {
    const res = await api.get('/questions', { params });
    return res.data.data;
  },
  getCountsBySubject: async (subjectId) => {
    const res = await api.get(`/questions/counts/${subjectId}`);
    return res.data.data;
  },
  create: async (payload) => {
    const res = await api.post('/questions', payload);
    return res.data.data;
  },
  update: async (id, payload) => {
    const res = await api.put(`/questions/${id}`, payload);
    return res.data.data;
  },
  remove: async (id) => {
    const res = await api.delete(`/questions/${id}`);
    return res.data.data;
  },
  importQuestions: async (payload) => {
    const res = await api.post('/questions/import', payload);
    return res.data.data;
  },
};
