import api from './api';

export const sensorService = {
  /**
   * Fetch the latest sensor reading for a device
   * GET /api/sensors/latest/:deviceId
   */
  getLatestSensorData: async (deviceId = 'SmartCare_C3_01') => {
    const res = await api.get(`/sensors/latest/${deviceId}`);
    return res.data; // { success: true, data: { ... } }
  },

  /**
   * Fetch historical sensor readings with pagination and filters
   * GET /api/sensors/history/:deviceId
   */
  getSensorHistory: async (deviceId = 'SmartCare_C3_01', params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page);
    if (params.limit) queryParams.append('limit', params.limit);
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);

    const res = await api.get(`/sensors/history/${deviceId}?${queryParams.toString()}`);
    return res.data; // { success: true, data: [...], meta: { ... } }
  },

  /**
   * Ingest real-time sensor reading from hardware or test runner
   * POST /api/sensors/data
   */
  postSensorData: async (payload) => {
    const res = await api.post('/sensors/data', payload);
    return res.data; // { success: true, message: '...', data: { ... } }
  },
};
