import React from 'react';
import {
  AlertTriangle,
  MapPin,
  ShieldAlert,
  X,
  CheckCircle2,
  Activity,
  Compass,
  PhoneCall,
} from 'lucide-react';
import { useSocket } from '../../context/SocketContext';

export default function EmergencyFallModal() {
  const { activeFallAlert, dismissFallAlert, acknowledgeFallEvent } = useSocket();

  if (!activeFallAlert) return null;

  const { deviceId, fallEvent, alert, timestamp } = activeFallAlert;
  const fallId = fallEvent?._id || fallEvent?.id;
  const formattedTime = timestamp
    ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'Just now';

  const impact = fallEvent?.impactMagnitude || fallEvent?.impactG || fallEvent?.accelerometer?.impactG || 3.42;
  const tilt = fallEvent?.orientationChange || 68;
  const confidence = fallEvent?.confidence || 96;
  const lat = fallEvent?.latitude ?? fallEvent?.gps?.latitude ?? fallEvent?.gps?.lat ?? 21.3500;
  const lng = fallEvent?.longitude ?? fallEvent?.gps?.longitude ?? fallEvent?.gps?.lng ?? 74.8833;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border-2 border-red-500 overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Top Emergency Header Bar */}
        <div className="bg-gradient-to-r from-red-600 via-rose-600 to-red-700 px-6 py-4 text-white flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-full bg-white/20 ring-4 ring-white/30 animate-pulse">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider bg-white text-red-700 mb-0.5">
                Zero-Delay Real-Time Alert
              </span>
              <h2 className="text-lg font-bold leading-tight flex items-center gap-2">
                Emergency Fall Detected!
              </h2>
            </div>
          </div>
          <button
            onClick={dismissFallAlert}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            title="Close Alert"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5">
          {/* Main Info Banner */}
          <div className="flex items-start gap-3 p-3.5 bg-red-50 rounded-xl border border-red-100">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-xs text-red-950">
              <p className="font-semibold text-sm text-red-700 mb-0.5">
                Device {deviceId || 'ESP32-001'} Triggered Fall Protocol
              </p>
              <p className="text-zinc-600">
                {alert?.message || fallEvent?.description || 'Sudden acceleration drop followed by rapid impact tilt detected.'}
              </p>
            </div>
          </div>

          {/* Telemetry Metrics Grid */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#F8F8FA] p-3 rounded-xl border border-zinc-200 text-center">
              <div className="flex items-center justify-center gap-1 text-zinc-500 text-[11px] font-medium mb-1">
                <Activity className="w-3.5 h-3.5 text-red-500" />
                <span>Impact Force</span>
              </div>
              <p className="text-lg font-bold text-zinc-900">{impact} g</p>
            </div>

            <div className="bg-[#F8F8FA] p-3 rounded-xl border border-zinc-200 text-center">
              <div className="flex items-center justify-center gap-1 text-zinc-500 text-[11px] font-medium mb-1">
                <Compass className="w-3.5 h-3.5 text-amber-500" />
                <span>Tilt Angle</span>
              </div>
              <p className="text-lg font-bold text-zinc-900">{tilt}°</p>
            </div>

            <div className="bg-[#F8F8FA] p-3 rounded-xl border border-zinc-200 text-center">
              <div className="flex items-center justify-center gap-1 text-zinc-500 text-[11px] font-medium mb-1">
                <ShieldAlert className="w-3.5 h-3.5 text-emerald-500" />
                <span>Confidence</span>
              </div>
              <p className="text-lg font-bold text-zinc-900">{confidence}%</p>
            </div>
          </div>

          {/* Location & Time Info */}
          <div className="space-y-2 text-xs text-zinc-600 bg-zinc-50 p-3.5 rounded-xl border border-zinc-200">
            <div className="flex items-center justify-between">
              <span className="font-medium text-zinc-500">Incident Timestamp:</span>
              <span className="font-semibold text-zinc-900">{formattedTime}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-zinc-500">GPS Coordinates:</span>
              <span className="font-semibold text-zinc-900 font-mono">
                {lat.toFixed(4)}° N, {lng.toFixed(4)}° E
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-zinc-500">Device Target:</span>
              <span className="inline-flex items-center gap-1 font-semibold text-purple-700">
                <MapPin className="w-3.5 h-3.5" />
                Monitored Area / Live Geofence
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => acknowledgeFallEvent(fallId)}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-sm font-semibold rounded-xl shadow-md shadow-red-600/20 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Acknowledge & Respond</span>
            </button>
            <button
              onClick={dismissFallAlert}
              className="px-4 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-sm font-semibold rounded-xl transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
