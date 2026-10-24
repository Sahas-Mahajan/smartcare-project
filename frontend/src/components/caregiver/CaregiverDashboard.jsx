import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  HeartPulse,
  ShieldCheck,
  ShieldAlert,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Radio,
  Zap,
  Activity,
} from 'lucide-react';
import MetricCard from '../common/MetricCard';
import Card from '../common/Card';
import HeartRateChart from '../charts/HeartRateChart';
import GpsMap from '../gps/GpsMap';
import LoadingState from '../common/LoadingState';
import ErrorState from '../common/ErrorState';
import Button from '../common/Button';
import { sensorService } from '../../services/sensorService';
import { deviceService } from '../../services/deviceService';
import { useSocket } from '../../context/SocketContext';

export default function CaregiverDashboard() {
  const {
    deviceId,
    isConnected,
    latestReading: socketReading,
    deviceStatus: socketDeviceStatus,
  } = useSocket();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [latestReading, setLatestReading] = useState(null);
  const [historyReadings, setHistoryReadings] = useState([]);
  const [deviceInfo, setDeviceInfo] = useState(null);

  const fetchDashboardData = useCallback(async () => {
    setError(null);

    try {
      // 1. Fetch latest sensor reading
      let latestData = null;
      try {
        const latestRes = await sensorService.getLatestSensorData(deviceId);
        latestData = latestRes?.data || null;
      } catch (err) {
        if (err.statusCode !== 404) {
          throw err;
        }
      }

      // 2. Fetch sensor history for charts
      let historyData = [];
      try {
        const historyRes = await sensorService.getSensorHistory(deviceId, { limit: 15 });
        historyData = historyRes?.data || [];
      } catch (err) {
        console.warn('[Sensor History Fetch]', err.message);
      }

      // 3. Fetch device metadata
      let devData = null;
      try {
        const devRes = await deviceService.getDevice(deviceId);
        devData = devRes?.data || null;
      } catch (err) {
        console.warn('[Device Fetch]', err.message);
      }

      setLatestReading(latestData);
      setHistoryReadings(historyData);
      setDeviceInfo(devData);
    } catch (err) {
      console.error('[Dashboard Error]', err);
      setError(err.message || 'Unable to connect to SmartCare API server');
    } finally {
      setLoading(false);
    }
  }, [deviceId]);

  // Initial load on mount
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Zero-delay real-time WebSocket sync for incoming vitals
  useEffect(() => {
    if (socketReading) {
      setLatestReading(socketReading);
      setHistoryReadings((prev) => {
        const next = [socketReading, ...prev.filter((r) => r._id !== socketReading._id)];
        return next.slice(0, 20);
      });
    }
  }, [socketReading]);

  // Format relative last seen
  const formatLastSeen = (timestamp) => {
    if (!timestamp) return 'Never';
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return 'Unknown';
    const secondsAgo = Math.floor((Date.now() - date.getTime()) / 1000);
    if (secondsAgo < 10) return 'Just now';
    if (secondsAgo < 60) return `${secondsAgo}s ago`;
    const minsAgo = Math.floor(secondsAgo / 60);
    if (minsAgo < 60) return `${minsAgo} min${minsAgo > 1 ? 's' : ''} ago`;
    const hoursAgo = Math.floor(minsAgo / 60);
    return `${hoursAgo} hr${hoursAgo > 1 ? 's' : ''} ago`;
  };

  // Derive heart rate status
  const getHeartRateStatus = (bpm) => {
    if (bpm === null || bpm === undefined) return 'No Signal';
    if (bpm < 60) return 'Low';
    if (bpm <= 100) return 'Normal';
    return 'Elevated';
  };

  if (loading) {
    return <LoadingState message="Connecting to SmartCare_C3_01 telemetry stream..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Backend Unavailable"
        message={error}
        onRetry={() => {
          setLoading(true);
          fetchDashboardData();
        }}
      />
    );
  }

  const isDeviceOnline =
    socketDeviceStatus === 'ONLINE' ||
    (latestReading?.timestamp &&
      Date.now() - new Date(latestReading.timestamp).getTime() < 60000);

  const heartRate = isDeviceOnline ? (latestReading?.heartRate ?? null) : null;
  const hrStatus = getHeartRateStatus(heartRate);
  const accel = isDeviceOnline ? (latestReading?.accelerometer || { x: 0, y: 0, z: 9.81 }) : { x: 0, y: 0, z: 0 };
  const gyro = isDeviceOnline ? (latestReading?.gyroscope || { x: 0, y: 0, z: 0 }) : { x: 0, y: 0, z: 0 };

  // Calculate live real-time G-force impact value
  const impactG = isDeviceOnline
    ? latestReading?.accelerometer?.impactG != null
      ? Number(latestReading.accelerometer.impactG)
      : latestReading?.telemetry?.impact_g != null
      ? Number(latestReading.telemetry.impact_g)
      : latestReading?.accelerometer
      ? Math.sqrt(
          Math.pow(latestReading.accelerometer.x || 0, 2) +
          Math.pow(latestReading.accelerometer.y || 0, 2) +
          Math.pow(latestReading.accelerometer.z || 9.81, 2)
        ) / 9.81
      : null
    : null;

  const isFallDetected =
    isDeviceOnline &&
    (latestReading?.status === 'FALL_DETECTED' || (impactG !== null && impactG >= 1.4));

  const gForceStatus = !isDeviceOnline || impactG === null
    ? 'No Signal'
    : isFallDetected
    ? '🚨 Fall Detected'
    : impactG > 1.2
    ? 'High Motion'
    : 'Normal Motion';

  const gForceStatusType = !isDeviceOnline || impactG === null
    ? 'danger'
    : isFallDetected
    ? 'danger'
    : impactG > 1.2
    ? 'warning'
    : 'success';

  const gps = (isDeviceOnline && latestReading?.gps) ? {
    ...latestReading.gps,
    satellites: latestReading.gps.satellites && latestReading.gps.satellites > 0 ? latestReading.gps.satellites : 1,
  } : {
    latitude: null,
    longitude: null,
    speed: null,
    satellites: 1,
    hdop: null,
    fix: false,
  };

  const formattedTimestamp = latestReading?.timestamp
    ? new Date(latestReading.timestamp).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <div className="space-y-6">
      {/* Top Controls Bar */}
      <div className="flex items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-[#E4E4E7]">
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#71717A] font-medium">
            Active Device: <strong className="text-[#18181B] font-mono">{deviceId}</strong>
          </span>
          <span className="hidden sm:inline text-zinc-300">|</span>
          <div className="flex items-center gap-1.5 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              {isConnected ? '⚡ Zero-Delay Stream Active' : 'Connecting to Stream...'}
            </span>
          </div>
        </div>
      </div>

      {/* 3 Top Metric Cards (Real Data) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Heart Rate Metric */}
        <MetricCard
          title="Heart Rate"
          value={heartRate !== null ? heartRate : '--'}
          unit={heartRate !== null ? 'BPM' : ''}
          statusText={hrStatus}
          statusType={hrStatus === 'Normal' ? 'success' : hrStatus === 'Elevated' ? 'warning' : 'danger'}
          icon={HeartPulse}
        />

        {/* Live Real-Time G-Force Impact Metric */}
        <MetricCard
          title="G-Force (Motion)"
          value={impactG !== null ? impactG.toFixed(2) : '--'}
          unit={impactG !== null ? 'G' : ''}
          statusText={gForceStatus}
          statusType={gForceStatusType}
          icon={isFallDetected ? ShieldAlert : Activity}
        />

        {/* Device Status Metric */}
        <MetricCard
          title="Device Status"
          value={isDeviceOnline ? 'ONLINE' : 'OFFLINE'}
          statusText={formatLastSeen(deviceInfo?.lastSeen || latestReading?.timestamp)}
          statusType={isDeviceOnline ? 'success' : 'danger'}
          icon={HardDrive}
        />
      </div>

      {/* Main Grid: Left (Heart Rate Chart) & Right (Location Map + Device Info) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Heart Rate */}
        <div className="lg:col-span-7 space-y-6">
          {/* Heart Rate Card */}
          <Card
            title="Heart Rate"
            subtitle="PulseSensor Optical PPG Analysis"
            headerClassName="bg-white"
          >
            <HeartRateChart
              height={280}
              showControls={true}
              currentBpm={heartRate}
              status={hrStatus}
              timestamp={formattedTimestamp}
              historyReadings={historyReadings}
            />
          </Card>
        </div>

        {/* Right Column: Location Map & Device Info */}
        <div className="lg:col-span-5 space-y-6">
          {/* Location Card */}
          <Card
            title="Location"
            subtitle="GY-NEO6M Real-time GPS Fix"
            action={
              <Link
                to="/gps-tracking"
                className="text-xs text-[#6C2BD9] hover:underline font-medium flex items-center gap-1"
              >
                <span>Full Map</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            }
          >
            <GpsMap
              latitude={gps.latitude}
              longitude={gps.longitude}
              speed={gps.speed}
              satellites={gps.satellites}
              hdop={gps.hdop}
              fix={gps.fix}
              deviceId={deviceId}
              height="190px"
              zoom={15}
              showFooterStats={true}
            />
          </Card>

          {/* Device Information Card */}
          <Card title="Device Information">
            <div className="space-y-3.5 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-[#F4F4F5]">
                <span className="text-[#71717A] font-medium">Device ID</span>
                <span className="font-semibold text-[#18181B] font-mono bg-[#FAF9FD] px-2 py-0.5 rounded border border-[#F3EEFF]">
                  {deviceId}
                </span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-[#F4F4F5]">
                <span className="text-[#71717A] font-medium">Status</span>
                <span
                  className={`inline-flex items-center gap-1.5 font-bold ${
                    isDeviceOnline ? 'text-[#16A34A]' : 'text-[#DC2626]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isDeviceOnline ? 'bg-[#16A34A] animate-pulse' : 'bg-[#DC2626]'
                    }`}
                  />
                  {isDeviceOnline ? 'ONLINE' : 'OFFLINE'}
                </span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-[#F4F4F5]">
                <span className="text-[#71717A] font-medium">Last Seen</span>
                <span className="text-[#18181B] font-medium">
                  {formatLastSeen(deviceInfo?.lastSeen || latestReading?.timestamp)}
                </span>
              </div>

              {/* Hardware Sensor Status */}
              <div className="pt-2">
                <p className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider mb-2">
                  Sensor Status
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-[#FAF9FD] border border-[#F3EEFF]">
                    <span className="font-medium text-[#18181B]">MPU6050 (Motion & Gyro)</span>
                    {isDeviceOnline && (latestReading?.accelerometer || latestReading?.gyroscope) ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16A34A]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                        Connected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                        Disconnected
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-lg bg-[#FAF9FD] border border-[#F3EEFF]">
                    <span className="font-medium text-[#18181B]">PulseSensor (Heart Rate)</span>
                    {isDeviceOnline && heartRate !== null && heartRate > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16A34A]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                        Connected ({heartRate} BPM)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                        Disconnected
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
