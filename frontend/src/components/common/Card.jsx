import React from 'react';

export default function Card({
  children,
  className = '',
  title,
  subtitle,
  action,
  headerClassName = '',
  bodyClassName = '',
  noPadding = false,
}) {
  return (
    <div
      className={`bg-white rounded-xl border border-[#E4E4E7] shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-card ${className}`}
    >
      {(title || action) && (
        <div
          className={`flex items-center justify-between px-5 py-4 border-b border-[#F1F1F4] ${headerClassName}`}
        >
          <div>
            {title && (
              <h3 className="text-sm font-semibold text-[#18181B] tracking-tight">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs text-[#71717A] mt-0.5">{subtitle}</p>
            )}
          </div>
          {action && <div className="flex items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={noPadding ? bodyClassName : `p-5 ${bodyClassName}`}>
        {children}
      </div>
    </div>
  );
}
