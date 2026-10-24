import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
} from 'lucide-react';
import FallStatusCard from '../components/falls/FallStatusCard';
import FallDetailsModal from '../components/falls/FallDetailsModal';
import { fallService } from '../services/fallService';
import { useSocket } from '../context/SocketContext';

export default function FallDetectionPage() {
  const {
    deviceId,
    activeFallAlert,
    triggerFallSimulation,
    acknowledgeFallEvent,
    isConnected,
  } = useSocket();

  const [currentStatus, setCurrentStatus] = useState('SAFE');
  const [lastChecked, setLastChecked] = useState('Just now');
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Load real fall events from backend on mount / deviceId change
  const loadFalls = async () => {
    try {
      const res = await fallService.getFallsByDevice(deviceId);
      if (res?.data && res.data.length > 0) {
        const formatted = res.data.map((evt) => ({
          id: evt._id,
          deviceId: evt.deviceId,
          time: new Date(evt.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          location: evt.latitude && evt.longitude ? `${evt.latitude}, ${evt.longitude}` : '19.9975, 73.7898',
          status: evt.status,
          severity: evt.severity,
          impactMagnitude: evt.impactMagnitude,
          orientationChange: evt.orientationChange,
          confidence: evt.confidence,
        }));
        setEvents(formatted);
      }
    } catch (err) {
      console.warn('[Fall Detection] Fall history load error:', err.message);
    }
  };

  useEffect(() => {
    loadFalls();
  }, [deviceId]);

  // Zero-delay socket listener for fall alerts
  useEffect(() => {
    if (activeFallAlert) {
      setCurrentStatus('FALL DETECTED');
      const { fallEvent } = activeFallAlert;
      if (fallEvent) {
        const newEvt = {
          id: fallEvent._id || `fall-${Date.now()}`,
          deviceId: fallEvent.deviceId || deviceId,
          time: new Date(fallEvent.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          location: fallEvent.latitude && fallEvent.longitude ? `${fallEvent.latitude}, ${fallEvent.longitude}` : '19.9975, 73.7898',
          status: fallEvent.status || 'DETECTED',
          severity: fallEvent.severity || 'CRITICAL',
          impactMagnitude: fallEvent.impactMagnitude || 3.2,
          orientationChange: fallEvent.orientationChange || 68,
          confidence: fallEvent.confidence || 95,
        };
        setEvents((prev) => [newEvt, ...prev.filter((e) => e.id !== newEvt.id)]);
        setSelectedEvent(newEvt);
      }
    }
  }, [activeFallAlert, deviceId]);

  const handleTriggerFall = async () => {
    setIsSimulating(true);
    try {
      await triggerFallSimulation();
    } catch (err) {
      console.error('[Trigger Fall Error]', err);
    } finally {
      setIsSimulating(false);
    }
  };

  const resetStatus = () => {
    setCurrentStatus('SAFE');
    setLastChecked(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Status */}
      <FallStatusCard
        status={currentStatus}
        lastChecked={lastChecked}
        fallDetails={selectedEvent}
      />

      {/* Simulator bar for testing UI states */}
      <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#E4E4E7] text-xs">
        <span className="text-[#71717A] font-medium">
          UI State Simulator (Hardware Test):
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={resetStatus}
            className={`px-3 py-1 rounded-lg font-medium transition-all ${
              currentStatus === 'SAFE'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-[#F4F4F5] text-[#71717A] hover:text-[#18181B]'
            }`}
          >
            Safe State
          </button>
          <button
            onClick={handleTriggerFall}
            disabled={isSimulating}
            className={`px-3 py-1 rounded-lg font-medium transition-all ${
              currentStatus === 'FALL DETECTED'
                ? 'bg-red-600 text-white shadow-sm'
                : 'bg-red-100 text-red-800 hover:bg-red-200'
            } disabled:opacity-50 flex items-center gap-1.5`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{isSimulating ? 'Broadcasting...' : 'Broadcast Real-Time Fall Event'}</span>
          </button>
        </div>
      </div>

      {/* Fall Details Modal */}
      <FallDetailsModal
        isOpen={Boolean(selectedEvent)}
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onDismiss={(id) => {
          setEvents(events.filter((e) => e.id !== id));
          if (events.length <= 1) resetStatus();
        }}
      />
    </div>
  );
}
