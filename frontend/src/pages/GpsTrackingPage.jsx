import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Navigation,
  RefreshCw,
  Play,
  RotateCcw,
} from 'lucide-react';
import Card from '../components/common/Card';
import GpsMap from '../components/gps/GpsMap';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import { sensorService } from '../services/sensorService';
import { useSocket } from '../context/SocketContext';

export default function GpsTrackingPage() {
  const { deviceId, latestReading: socketReading, isConnected, deviceStatus } = useSocket();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [address, setAddress] = useState('');
  const [addressLoading, setAddressLoading] = useState(false);
  const [historyTrail, setHistoryTrail] = useState([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const simIntervalRef = useRef(null);

  const [gps, setGps] = useState({
    latitude: null,
    longitude: null,
    speed: null,
    satellites: 1,
    hdop: null,
    fix: false,
    timestamp: null,
  });

  // Reverse geocoding via OpenStreetMap Nominatim
  const resolveAddress = useCallback(async (lat, lng) => {
    if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) return;
    try {
      setAddressLoading(true);
      const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=18&addressdetails=1`;
      const res = await fetch(url, {
        headers: { 'Accept-Language': 'en' },
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.display_name) {
          setAddress(data.display_name);
        }
      }
    } catch {
      // Fallback silently if offline or rate limited
    } finally {
      setAddressLoading(false);
    }
  }, []);

  // Fetch latest telemetry and historical trail from server
  const fetchGpsData = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      setError(null);

      // 1. Fetch latest reading
      const res = await sensorService.getLatestSensorData(deviceId);
      const isLiveRecent =
        res?.data?.timestamp &&
        Date.now() - new Date(res.data.timestamp).getTime() < 60000;

      // Only treat GPS as active if device is currently ONLINE and sent recent data
      if (res?.data?.gps?.fix && isLiveRecent && deviceStatus === 'ONLINE') {
        const g = res.data.gps;
        setGps({
          ...g,
          satellites: g.satellites && g.satellites > 0 ? g.satellites : 1,
          timestamp: res.data.timestamp || new Date().toISOString(),
        });
        if (g.latitude != null && g.longitude != null) {
          resolveAddress(g.latitude, g.longitude);
        }
      } else {
        // Hardware is not connected / offline -> GPS is OFF / Standby
        setGps({
          latitude: null,
          longitude: null,
          speed: null,
          satellites: 1,
          hdop: null,
          fix: false,
          timestamp: null,
        });
        setAddress('');
      }

      // 2. Fetch recent GPS history for movement trail (if any)
      try {
        const histRes = await sensorService.getSensorHistory(deviceId, { limit: 40 });
        if (histRes?.data && Array.isArray(histRes.data)) {
          const validPoints = histRes.data
            .filter((item) => item?.gps?.fix && item?.gps?.latitude != null && item?.gps?.longitude != null)
            .map((item) => ({
              latitude: Number(item.gps.latitude),
              longitude: Number(item.gps.longitude),
              speed: item.gps.speed,
              satellites: item.gps.satellites && item.gps.satellites > 0 ? item.gps.satellites : 1,
              hdop: item.gps.hdop,
              timestamp: item.timestamp,
            }));

          // Reverse so oldest is first for correct path direction
          const sorted = [...validPoints].reverse();
          setHistoryTrail(sorted);
        }
      } catch {
        // Non-critical: history trail optional
      }
    } catch (err) {
      if (err.statusCode !== 404) {
        setError(err.message || 'Unable to fetch GPS data from server');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Initial fetch on mount
  useEffect(() => {
    fetchGpsData();
  }, [deviceId]);

  // Real-time GPS coordinates stream via WebSockets
  useEffect(() => {
    if (socketReading?.gps) {
      const socketGps = socketReading.gps;
      const readingTimestamp = socketReading.timestamp || new Date().toISOString();
      const hasValidCoords =
        socketGps.latitude != null &&
        socketGps.longitude != null &&
        !isNaN(socketGps.latitude) &&
        !isNaN(socketGps.longitude);
      const isFix = Boolean(socketGps.fix) && hasValidCoords;

      setGps({
        ...socketGps,
        satellites: socketGps.satellites && socketGps.satellites > 0 ? socketGps.satellites : 1,
        fix: isFix,
        timestamp: readingTimestamp,
      });

      if (isFix) {
        const newPoint = {
          latitude: Number(socketGps.latitude),
          longitude: Number(socketGps.longitude),
          speed: socketGps.speed,
          satellites: socketGps.satellites && socketGps.satellites > 0 ? socketGps.satellites : 1,
          hdop: socketGps.hdop,
          timestamp: readingTimestamp,
        };

        // Append to history trail
        setHistoryTrail((prev) => [...prev.slice(-49), newPoint]);

        // Reverse geocoding lookup
        resolveAddress(socketGps.latitude, socketGps.longitude);
      }
    }
  }, [socketReading, resolveAddress]);

  // Cleanup simulation interval
  useEffect(() => {
    return () => {
      if (simIntervalRef.current) clearInterval(simIntervalRef.current);
    };
  }, []);

  // Interactive Live GPS Simulation / Test Coordinate Injector
  const toggleSimulation = () => {
    if (isSimulating) {
      if (simIntervalRef.current) clearInterval(simIntervalRef.current);
      setIsSimulating(false);

      // If hardware is not connected, restore to standby
      if (!socketReading?.gps?.fix || deviceStatus !== 'ONLINE') {
        setGps({
          latitude: null,
          longitude: null,
          speed: null,
          satellites: 1,
          hdop: null,
          fix: false,
          timestamp: null,
        });
        setAddress('');
      }
      return;
    }

    setIsSimulating(true);

    const startSim = (baseLat, baseLng) => {
      let step = 0;
      simIntervalRef.current = setInterval(async () => {
        step += 1;
        const dLat = Math.sin(step * 0.3) * 0.0003;
        const dLng = Math.cos(step * 0.3) * 0.0003;
        const curLat = Number((baseLat + dLat).toFixed(6));
        const curLng = Number((baseLng + dLng).toFixed(6));
        const curSpeed = Number((2.5 + Math.sin(step) * 1.5).toFixed(1));

        const simulatedPayload = {
          deviceId,
          timestamp: new Date().toISOString(),
          heartRate: 74,
          accelerometer: { x: 0.05, y: -0.02, z: 0.98 },
          gyroscope: { x: 0.1, y: 0.0, z: -0.1 },
          gps: {
            latitude: curLat,
            longitude: curLng,
            speed: curSpeed,
            satellites: 1,
            hdop: 1.1,
            fix: true,
          },
        };

        try {
          await sensorService.postSensorData(simulatedPayload);
        } catch {
          // Apply locally if network POST fails
          setGps(simulatedPayload.gps);
          setHistoryTrail((prev) => [
            ...prev.slice(-49),
            { ...simulatedPayload.gps, timestamp: simulatedPayload.timestamp },
          ]);
          resolveAddress(curLat, curLng);
        }
      }, 2500);
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          startSim(pos.coords.latitude, pos.coords.longitude);
        },
        () => {
          startSim(19.9975, 73.7898);
        },
        { timeout: 3000 }
      );
    } else {
      startSim(19.9975, 73.7898);
    }
  };

  if (loading) {
    return <LoadingState message="Connecting to GPS receiver telemetry..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="GPS Telemetry Unavailable"
        message={error}
        onRetry={() => {
          setLoading(true);
          fetchGpsData();
        }}
      />
    );
  }

  const hasFix = Boolean(gps.fix) && gps.latitude != null && gps.longitude != null;

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4.5 rounded-2xl border border-[#E4E4E7] shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#F3EEFF] text-[#6C2BD9] flex items-center justify-center shadow-inner">
            <Navigation className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#18181B]">
                Live GPS Tracking
              </h2>
              {hasFix ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  LIVE FIX
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  STANDBY / OFF
                </span>
              )}
            </div>
            <p className="text-xs text-[#71717A] mt-0.5">
              Real-time spatial positioning and trajectory tracking for <span className="font-mono font-semibold text-[#18181B]">{deviceId}</span>
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Test Coordinate Simulator Toggle */}
          <button
            type="button"
            onClick={toggleSimulation}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
              isSimulating
                ? 'bg-amber-50 text-amber-700 border-amber-300 animate-pulse'
                : 'bg-white hover:bg-[#F8F8FA] text-[#71717A] border-[#E4E4E7]'
            }`}
            title="Inject simulated walking movement coordinates to test map polyline tracking"
          >
            {isSimulating ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 text-[#6C2BD9]" />}
            <span>{isSimulating ? 'Stop Simulator' : 'Test GPS Movement'}</span>
          </button>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={() => fetchGpsData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#F8F8FA] text-xs font-semibold text-[#71717A] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Full-Width Live Interactive Map Card */}
      <Card
        title="Live Interactive Map"
        subtitle={
          hasFix
            ? address || `Coordinates: ${Number(gps.latitude).toFixed(5)}, ${Number(gps.longitude).toFixed(5)}`
            : 'GPS module is in standby mode. Live map will activate when ESP32 telemetry hardware connects.'
        }
      >
        <div className="h-[580px]">
          <GpsMap
            latitude={gps.latitude}
            longitude={gps.longitude}
            speed={gps.speed}
            satellites={gps.satellites && gps.satellites > 0 ? gps.satellites : 1}
            hdop={gps.hdop}
            fix={gps.fix}
            deviceId={deviceId}
            height="100%"
            zoom={16}
            showFooterStats={true}
            historyTrail={historyTrail}
            showGeofence={false}
            interactiveControls={true}
            resolvedAddress={address}
          />
        </div>
      </Card>
    </div>
  );
}

