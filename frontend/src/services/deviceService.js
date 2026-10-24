import api from './api';

export const deviceService = {
  /**
   * Fetch device metadata and sensor diagnostic status
   * GET /api/devices/:deviceId
   */
  getDevice: async (deviceId = 'SmartCare_C3_01') => {
    const res = await api.get(`/devices/${deviceId}`);
    return res.data; // { success: true, data: { ... } }
  },

  /**
   * Fetch all registered devices
   * GET /api/devices
   */
  getDevices: async () => {
    const res = await api.get('/devices');
    return res.data; // { success: true, data: [ ... ], meta: { count: N } }
  },
};
