import api from './axios';

export const attemptApi = {
  start: async (roomCode) => {
    const res = await api.post('/attempts/start', { roomCode });
    return res.data.data;
  },
  getMyHistory: async () => {
    const res = await api.get('/attempts/my-history');
    return res.data.data;
  },
  getById: async (attemptId) => {
    const res = await api.get(`/attempts/${attemptId}`);
    return res.data.data;
  },
  saveAnswer: async (attemptId, payload) => {
    const res = await api.patch(`/attempts/${attemptId}/answer`, payload);
    return res.data.data;
  },
  submit: async (attemptId) => {
    const res = await api.post(`/attempts/${attemptId}/submit`);
    return res.data.data;
  },
};
