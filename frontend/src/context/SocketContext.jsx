import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import socketService from '../services/socketService';
import authService from '../services/authService';
import { fallService } from '../services/fallService';
import { alertService } from '../services/alertService';
import { deviceService } from '../services/deviceService';
import { sensorService } from '../services/sensorService';

const SocketContext = createContext(null);

export function SocketProvider({ children, defaultDeviceId = 'SmartCare_C3_01' }) {
  const [deviceId, setDeviceId] = useState(defaultDeviceId);
  const [isConnected, setIsConnected] = useState(false);
  const [latestReading, setLatestReading] = useState(null);
  const [liveHistory, setLiveHistory] = useState([]);
  const [activeFallAlert, setActiveFallAlert] = useState(null);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(0);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [deviceStatus, setDeviceStatus] = useState('OFFLINE');
  const [lastPacketTime, setLastPacketTime] = useState(null);

  // Initialize socket connection & listeners
  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    socketService.connect();
    socketService.joinDevice(deviceId, currentUser);

    // Initial connection status
    setIsConnected(socketService.isConnected());

    // Listen to connection changes
    const unsubConn = socketService.subscribe('connection_change', ({ connected }) => {
      setIsConnected(connected);
    });

    // Listen to real-time vitals
    const unsubSensor = socketService.subscribe('sensor:data', (data) => {
      if (!data) return;
      if (data.deviceId && data.deviceId !== deviceId) {
        setDeviceId(data.deviceId);
      }
      setLatestReading(data);
      setLastPacketTime(new Date());
      setDeviceStatus('ONLINE');

      // Append to live history sliding window (max 20 records)
      setLiveHistory((prev) => {
        const next = [data, ...prev];
        return next.slice(0, 20);
      });
    });

    // Listen to zero-delay fall alerts
    const unsubFall = socketService.subscribe('fall:alert', (fallPayload) => {
      console.warn('🚨 [SocketContext] Real-time Zero-Delay Fall Alert received:', fallPayload);
      setActiveFallAlert(fallPayload);

      // Prepend to alerts if alert object is present
      if (fallPayload.alert) {
        setRecentAlerts((prev) => [fallPayload.alert, ...prev]);
        setUnreadAlertsCount((prev) => prev + 1);
      }
    });

    // Listen to generic real-time system alerts
    const unsubAlert = socketService.subscribe('alert:new', (newAlert) => {
      if (!newAlert) return;
      setRecentAlerts((prev) => [newAlert, ...prev]);
      setUnreadAlertsCount((prev) => prev + 1);
    });

    // Listen to device online/offline status
    const unsubStatus = socketService.subscribe('device:status', (statusData) => {
      if (statusData?.status) {
        setDeviceStatus(statusData.status);
      }
    });

    return () => {
      unsubConn();
      unsubSensor();
      unsubFall();
      unsubAlert();
      unsubStatus();
      socketService.leaveDevice(deviceId);
    };
  }, [deviceId]);

  // Initial load of unread alert count and device status
  useEffect(() => {
    let isMounted = true;
    const loadInitialState = async () => {
      try {
        const res = await alertService.getAlertsByDevice(deviceId);
        if (isMounted && res?.meta?.unreadCount !== undefined) {
          setUnreadAlertsCount(res.meta.unreadCount);
          if (res?.data) {
            setRecentAlerts(res.data.slice(0, 10));
          }
        }
      } catch (err) {
        console.warn('[SocketContext] Alert count fetch warning:', err.message);
      }

      try {
        const devRes = await deviceService.getDevice(deviceId);
        if (isMounted && devRes?.data?.status) {
          setDeviceStatus(devRes.data.status);
        }
      } catch (devErr) {
        console.warn('[SocketContext] Device status fetch warning:', devErr.message);
      }

      try {
        const latestRes = await sensorService.getLatestSensorData(deviceId);
        if (isMounted && latestRes?.data) {
          setLatestReading(latestRes.data);
          const isFresh = latestRes.data.timestamp && (Date.now() - new Date(latestRes.data.timestamp).getTime() < 60000);
          if (isFresh) {
            setDeviceStatus('ONLINE');
          }
        }
      } catch (latestErr) {
        console.warn('[SocketContext] Latest reading fetch warning:', latestErr.message);
      }
    };
    loadInitialState();
    return () => {
      isMounted = false;
    };
  }, [deviceId]);

  const switchDevice = useCallback((newDeviceId) => {
    if (newDeviceId && newDeviceId !== deviceId) {
      const currentUser = authService.getCurrentUser();
      socketService.leaveDevice(deviceId);
      setDeviceId(newDeviceId);
      socketService.joinDevice(newDeviceId, currentUser);
    }
  }, [deviceId]);

  const dismissFallAlert = useCallback(() => {
    setActiveFallAlert(null);
  }, []);

  const acknowledgeFallEvent = useCallback(async (fallId) => {
    try {
      if (fallId) {
        await fallService.updateFallStatus(fallId, 'ACKNOWLEDGED');
      }
      setActiveFallAlert(null);
    } catch (err) {
      console.error('[SocketContext] Error acknowledging fall:', err);
      setActiveFallAlert(null);
    }
  }, []);

  const triggerFallSimulation = useCallback(async (customPayload = {}) => {
    try {
      const payload = {
        deviceId,
        severity: 'CRITICAL',
        confidence: 96,
        impactMagnitude: (3.2 + Math.random() * 0.8).toFixed(2),
        orientationChange: Math.floor(65 + Math.random() * 20),
        inactivityDetected: true,
        latitude: 19.9975,
        longitude: 73.7898,
        description: 'Simulated high-G acceleration impact followed by inactivity',
        ...customPayload,
      };

      const res = await fallService.triggerFallSimulation(payload);
      return res;
    } catch (err) {
      console.error('[SocketContext] Error triggering fall simulation:', err);
      throw err;
    }
  }, [deviceId]);

  const value = {
    deviceId,
    switchDevice,
    isConnected,
    latestReading,
    liveHistory,
    activeFallAlert,
    dismissFallAlert,
    acknowledgeFallEvent,
    triggerFallSimulation,
    unreadAlertsCount,
    setUnreadAlertsCount,
    recentAlerts,
    setRecentAlerts,
    deviceStatus,
    lastPacketTime,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}

export default SocketContext;
