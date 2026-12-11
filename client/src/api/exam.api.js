import api from './axios';

export const examApi = {
  list: async () => {
    const res = await api.get('/exams');
    return res.data.data;
  },
  getById: async (id) => {
    const res = await api.get(`/exams/${id}`);
    return res.data.data;
  },
  create: async (payload) => {
    const res = await api.post('/exams', payload);
    return res.data.data;
  },
  update: async (id, payload) => {
    const res = await api.put(`/exams/${id}`, payload);
    return res.data.data;
  },
  toggleOpen: async (id) => {
    const res = await api.patch(`/exams/${id}/toggle`);
    return res.data.data;
  },
  remove: async (id) => {
    const res = await api.delete(`/exams/${id}`);
    return res.data.data;
  },
  getMonitorSnapshot: async (id) => {
    const res = await api.get(`/exams/${id}/monitor`);
    return res.data.data;
  },
  getResults: async (id) => {
    const res = await api.get(`/exams/${id}/results`);
    return res.data.data;
  },
  getAttemptViolations: async (examId, attemptId) => {
    const res = await api.get(`/exams/${examId}/attempts/${attemptId}/violations`);
    return res.data.data;
  },
  reopenAttempt: async (examId, attemptId, payload) => {
    const res = await api.post(`/exams/${examId}/attempts/${attemptId}/reopen`, payload);
    return res.data.data;
  },
  allowRetake: async (examId, attemptId) => {
    const res = await api.delete(`/exams/${examId}/attempts/${attemptId}/retake`);
    return res.data.data;
  },
};
