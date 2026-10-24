import React from 'react';
import { ShieldCheck, ShieldAlert, AlertTriangle } from 'lucide-react';

export default function FallStatusCard({
  status = 'SAFE',
  lastChecked = '10:32 AM',
  fallDetails = null,
  className = '',
}) {
  const isSafe = status === 'SAFE';
  const isWarning = status === 'WARNING';
  const isDanger = status === 'FALL DETECTED';

  const getStyle = () => {
    if (isDanger) {
      return {
        bg: 'bg-[#FEF2F2]',
        border: 'border-[#FECACA]',
        iconBg: 'bg-[#DC2626]',
        iconColor: 'text-white',
        textColor: 'text-[#DC2626]',
        subColor: 'text-[#991B1B]',
        icon: ShieldAlert,
        statusText: 'FALL DETECTED',
        description: 'A high-impact motion event with orientation change was detected.',
      };
    }
    if (isWarning) {
      return {
        bg: 'bg-[#FFFBEB]',
        border: 'border-[#FDE68A]',
        iconBg: 'bg-[#F59E0B]',
        iconColor: 'text-white',
        textColor: 'text-[#B45309]',
        subColor: 'text-[#92400E]',
        icon: AlertTriangle,
        statusText: 'WARNING',
        description: 'Unusual acceleration pattern detected. Monitoring closely.',
      };
    }
    return {
      bg: 'bg-[#F0FDF4]',
      border: 'border-[#BBF7D0]',
      iconBg: 'bg-[#16A34A]',
      iconColor: 'text-white',
      textColor: 'text-[#15803D]',
      subColor: 'text-[#166534]',
      icon: ShieldCheck,
      statusText: 'SAFE',
      description: 'No fall detected',
    };
  };

  const style = getStyle();
  const Icon = style.icon;

  return (
    <div
      className={`rounded-2xl border ${style.border} ${style.bg} p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 transition-all ${className}`}
    >
      <div className="flex items-center gap-5">
        <div
          className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl ${style.iconBg} ${style.iconColor} flex items-center justify-center shadow-md flex-shrink-0`}
        >
          <Icon className="w-9 h-9 sm:w-11 sm:h-11 stroke-[2]" />
        </div>

        <div>
          <div className="flex items-center gap-3">
            <h2 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${style.textColor}`}>
              {style.statusText}
            </h2>
          </div>
          <p className={`text-sm sm:text-base font-medium mt-1 ${style.subColor}`}>
            {style.description}
          </p>

          {isDanger && fallDetails && (
            <div className="mt-3 flex flex-wrap gap-4 text-xs font-mono text-[#991B1B] bg-white/70 p-2.5 rounded-lg border border-red-200">
              <span>Device: <strong>{fallDetails.deviceId || 'ESP32-001'}</strong></span>
              <span>Time: <strong>{fallDetails.timestamp || '10:32 AM'}</strong></span>
              <span>Coords: <strong>{fallDetails.coords || '19.9975, 73.7898'}</strong></span>
            </div>
          )}
        </div>
      </div>

      <div className="text-left md:text-right border-t md:border-t-0 pt-3 md:pt-0 border-black/5 w-full md:w-auto">
        <p className="text-xs text-[#71717A] uppercase font-medium tracking-wider">
          Last checked
        </p>
        <p className="text-sm font-semibold text-[#18181B] mt-0.5">
          {lastChecked}
        </p>
      </div>
    </div>
  );
}
