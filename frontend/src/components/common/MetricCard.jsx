import React from 'react';
import StatusBadge from './StatusBadge';

export default function MetricCard({
  title,
  value,
  unit,
  statusText,
  statusType = 'success',
  icon: Icon,
  className = '',
}) {
  return (
    <div
      className={`bg-white rounded-xl border border-[#E4E4E7] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] hover:border-[#D4D4D8] transition-all flex flex-col justify-between ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#71717A] uppercase tracking-wider">
          {title}
        </span>
        {Icon && (
          <div className="w-8 h-8 rounded-lg bg-[#F3EEFF] text-[#6C2BD9] flex items-center justify-center">
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="my-3">
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tracking-tight text-[#18181B]">
            {value}
          </span>
          {unit && (
            <span className="text-xs font-semibold text-[#71717A]">
              {unit}
            </span>
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-[#F4F4F5] flex items-center">
        <StatusBadge type={statusType} text={statusText} />
      </div>
    </div>
  );
}
