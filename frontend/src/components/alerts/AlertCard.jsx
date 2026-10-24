import React from 'react';
import {
  ShieldAlert,
  Heart,
  MapPinOff,
  HardDrive,
  AlertTriangle,
  Check,
} from 'lucide-react';

export default function AlertCard({ alert, onMarkAsRead }) {
  const getIcon = () => {
    switch (alert.type) {
      case 'fall':
        return {
          icon: ShieldAlert,
          bg: 'bg-[#FEE2E2]',
          text: 'text-[#DC2626]',
        };
      case 'heart_rate':
        return {
          icon: Heart,
          bg: 'bg-[#FEF3C7]',
          text: 'text-[#D97706]',
        };
      case 'gps':
        return {
          icon: MapPinOff,
          bg: 'bg-[#DBEAFE]',
          text: 'text-[#2563EB]',
        };
      case 'device':
        return {
          icon: HardDrive,
          bg: 'bg-[#F4F4F5]',
          text: 'text-[#71717A]',
        };
      default:
        return {
          icon: AlertTriangle,
          bg: 'bg-[#F3EEFF]',
          text: 'text-[#6C2BD9]',
        };
    }
  };

  const { icon: Icon, bg, text } = getIcon();

  return (
    <div
      className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-4 ${
        !alert.read
          ? 'bg-[#FAF8FF] border-[#E9DEFF]'
          : 'bg-white border-[#E4E4E7] hover:border-[#D4D4D8]'
      }`}
    >
      <div className="flex items-start gap-3.5 flex-1 min-w-0">
        <div
          className={`w-9 h-9 rounded-lg ${bg} ${text} flex items-center justify-center flex-shrink-0 mt-0.5`}
        >
          <Icon className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-xs sm:text-sm font-semibold text-[#18181B]">
              {alert.title}
            </h4>
            {!alert.read && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FEE2E2] text-[#DC2626]">
                Unread
              </span>
            )}
          </div>
          <p className="text-xs text-[#71717A] mt-0.5 leading-relaxed">
            {alert.message}
          </p>
          {alert.location && alert.location !== 'N/A' && (
            <p className="text-[11px] text-[#A1A1AA] mt-1 font-mono">
              Coordinates: {alert.location}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col items-end gap-2 flex-shrink-0">
        <span className="text-xs text-[#71717A] whitespace-nowrap">
          {alert.time}
        </span>
        {!alert.read && onMarkAsRead && (
          <button
            onClick={() => onMarkAsRead(alert.id)}
            className="text-[11px] font-medium text-[#6C2BD9] hover:text-[#5B21B6] hover:underline flex items-center gap-1"
          >
            <Check className="w-3 h-3" />
            <span>Mark read</span>
          </button>
        )}
      </div>
    </div>
  );
}
