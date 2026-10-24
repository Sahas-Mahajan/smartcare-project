import api from './api';

export const alertService = {
  /**
   * Fetch alerts for a device
   * GET /api/alerts/:deviceId
   */
  getAlertsByDevice: async (deviceId = 'SmartCare_C3_01') => {
    try {
      const res = await api.get(`/alerts/${deviceId}`);
      return res.data; // { success: true, data: [ ... ] }
    } catch {
      return { success: true, data: [] };
    }
  },

  /**
   * Mark a specific alert as read
   * PUT /api/alerts/:alertId/read
   */
  markAlertRead: async (alertId) => {
    const res = await api.put(`/alerts/${alertId}/read`);
    return res.data;
  },
};
