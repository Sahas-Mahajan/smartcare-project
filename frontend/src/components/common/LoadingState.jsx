import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingState({
  message = 'Loading real-time telemetry...',
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-12 rounded-xl bg-white border border-[#E4E4E7] shadow-[0_1px_3px_rgba(0,0,0,0.03)] text-center ${className}`}
    >
      <div className="w-12 h-12 rounded-full bg-[#F3EEFF] text-[#6C2BD9] flex items-center justify-center mb-3">
        <Loader2 className="w-6 h-6 animate-spin stroke-[2.2]" />
      </div>
      <p className="text-sm font-semibold text-[#18181B]">{message}</p>
      <p className="text-xs text-[#71717A] mt-1">Connecting to SmartCare API</p>
    </div>
  );
}
