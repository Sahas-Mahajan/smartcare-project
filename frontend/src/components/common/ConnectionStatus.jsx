import React from 'react';

export default function ConnectionStatus({ status = 'LIVE', className = '' }) {
  const statusStyles = {
    LIVE: {
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
      pulse: 'animate-ping bg-emerald-400',
      label: 'LIVE',
    },
    CONNECTING: {
      bg: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
      pulse: 'animate-ping bg-amber-400',
      label: 'CONNECTING',
    },
    DISCONNECTED: {
      bg: 'bg-rose-50 text-rose-700 border-rose-200',
      dot: 'bg-rose-500',
      pulse: '',
      label: 'DISCONNECTED',
    },
  };

  const current = statusStyles[status] || statusStyles.LIVE;

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide border ${current.bg} ${className}`}
    >
      <span className="relative flex h-2 w-2">
        {current.pulse && (
          <span
            className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${current.pulse}`}
          />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${current.dot}`} />
      </span>
      <span>{current.label}</span>
    </div>
  );
}
