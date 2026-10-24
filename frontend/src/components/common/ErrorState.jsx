import React from 'react';
import { AlertCircle, RefreshCw, ServerOff } from 'lucide-react';
import Button from './Button';

export default function ErrorState({
  title = 'Backend Unavailable',
  message = 'Unable to connect to SmartCare API server. Please ensure the backend server and MongoDB are active.',
  onRetry,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-10 rounded-xl bg-white border border-red-200 shadow-[0_1px_3px_rgba(0,0,0,0.03)] text-center ${className}`}
    >
      <div className="w-14 h-14 rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center mb-3.5">
        <ServerOff className="w-7 h-7 stroke-[1.8]" />
      </div>
      <h3 className="text-base font-bold text-[#18181B]">{title}</h3>
      <p className="text-xs text-[#71717A] max-w-md mt-1.5 mb-5 leading-relaxed">
        {message}
      </p>
      {onRetry && (
        <Button
          variant="primary"
          size="sm"
          icon={RefreshCw}
          onClick={onRetry}
        >
          Retry Connection
        </Button>
      )}
    </div>
  );
}
