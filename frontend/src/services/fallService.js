import api from './api';

export const fallService = {
  /**
   * Fetch fall incidents for a device
   * GET /api/falls/device/:deviceId
   */
  getFallsByDevice: async (deviceId = 'SmartCare_C3_01') => {
    try {
      const res = await api.get(`/falls/device/${deviceId}`);
      return res.data; // { success: true, data: [ ... ] }
    } catch {
      return { success: true, data: [] };
    }
  },

  /**
   * Fetch a single fall incident by ID
   * GET /api/falls/event/:fallId
   */
  getFallById: async (fallId) => {
    const res = await api.get(`/falls/event/${fallId}`);
    return res.data;
  },

  /**
   * Trigger or simulate a fall event on the backend (broadcasts via WebSocket)
   * POST /api/falls/trigger
   */
  triggerFallSimulation: async (payload = {}) => {
    const res = await api.post('/falls/trigger', payload);
    return res.data;
  },

  /**
   * Update fall status (e.g. ACKNOWLEDGED or RESOLVED)
   * PATCH /api/falls/:fallId/status
   */
  updateFallStatus: async (fallId, status = 'ACKNOWLEDGED') => {
    const res = await api.patch(`/falls/${fallId}/status`, { status });
    return res.data;
  },

  /**
   * Update calibration settings
   */
  updateCalibrationSettings: (settings) => {
    localStorage.setItem('smartcare_fall_calibration', JSON.stringify(settings));
    return { success: true, data: settings };
  },
};

