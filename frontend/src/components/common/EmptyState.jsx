import React from 'react';
import { ShieldCheck } from 'lucide-react';

export default function EmptyState({
  icon: Icon = ShieldCheck,
  title = 'No data found',
  description = 'There is no information to display at this moment.',
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-8 rounded-xl border border-dashed border-[#E4E4E7] bg-[#FAFAFC] ${className}`}
    >
      <div className="w-12 h-12 rounded-full bg-[#F3EEFF] text-[#6C2BD9] flex items-center justify-center mb-3">
        <Icon className="w-6 h-6 stroke-[1.75]" />
      </div>
      <h4 className="text-sm font-semibold text-[#18181B] mb-1">{title}</h4>
      <p className="text-xs text-[#71717A] max-w-sm mb-4 leading-relaxed">
        {description}
      </p>
      {action && <div>{action}</div>}
    </div>
  );
}
