import React from 'react';
import { X, ShieldAlert, MapPin, Clock, HardDrive, CheckCircle } from 'lucide-react';
import Button from '../common/Button';

export default function FallDetailsModal({ isOpen, onClose, event, onDismiss }) {
  if (!isOpen || !event) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in duration-150">
        <div className="p-5 border-b border-[#F1F1F4] flex items-center justify-between bg-[#FEF2F2]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#DC2626] text-white flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#991B1B]">Fall Incident Detected</h3>
              <p className="text-[11px] text-[#B91C1C]">High-priority event</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#71717A] hover:text-[#18181B] p-1 rounded-lg hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs text-[#71717A] leading-relaxed">
            The system recorded an abrupt impact and subsequent inactivity matching the calibrated fall thresholds.
          </p>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#FAF9FD] border border-[#F3EEFF]">
              <div className="flex items-center gap-1.5 text-[#71717A] mb-1">
                <HardDrive className="w-3.5 h-3.5 text-[#6C2BD9]" />
                <span>Device ID</span>
              </div>
              <p className="font-semibold text-[#18181B]">{event.deviceId || 'ESP32-001'}</p>
            </div>

            <div className="p-3 rounded-lg bg-[#FAF9FD] border border-[#F3EEFF]">
              <div className="flex items-center gap-1.5 text-[#71717A] mb-1">
                <Clock className="w-3.5 h-3.5 text-[#6C2BD9]" />
                <span>Time Recorded</span>
              </div>
              <p className="font-semibold text-[#18181B]">{event.time || '10:32 AM'}</p>
            </div>

            <div className="p-3 rounded-lg bg-[#FAF9FD] border border-[#F3EEFF] col-span-2">
              <div className="flex items-center gap-1.5 text-[#71717A] mb-1">
                <MapPin className="w-3.5 h-3.5 text-[#6C2BD9]" />
                <span>GPS Fall Coordinates</span>
              </div>
              <p className="font-mono font-semibold text-[#18181B]">
                {event.location || '19.9975, 73.7898 (GY-NEO6M)'}
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-[#F8F8FA] border-t border-[#F1F1F4] flex justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={CheckCircle}
            onClick={() => {
              if (onDismiss) onDismiss(event.id);
              onClose();
            }}
          >
            Acknowledge & Clear
          </Button>
        </div>
      </div>
    </div>
  );
}
