import api from './api';

export const alertService = {
  getAlerts: async (filters = {}) => {
    const response = await api.get('/api/alerts', { params: filters });
    return response.data;
  },

  dismissAlert: async (id) => {
    const response = await api.put(`/api/alerts/${id}/dismiss`);
    return response.data;
  },

  snoozeAlert: async (id, days) => {
    const response = await api.put(`/api/alerts/${id}/snooze`, { snoozeDays: days });
    return response.data;
  },
};
