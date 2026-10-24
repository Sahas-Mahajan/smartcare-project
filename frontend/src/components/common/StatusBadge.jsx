import React from 'react';

export default function StatusBadge({
  text,
  type = 'success',
  variant = 'dot', // 'dot' | 'pill'
  className = '',
}) {
  const colorMap = {
    success: {
      text: 'text-[#16A34A]',
      dot: 'bg-[#16A34A]',
      bg: 'bg-[#DCFCE7]',
      border: 'border-green-200',
    },
    warning: {
      text: 'text-[#D97706]',
      dot: 'bg-[#F59E0B]',
      bg: 'bg-[#FEF3C7]',
      border: 'border-amber-200',
    },
    danger: {
      text: 'text-[#DC2626]',
      dot: 'bg-[#DC2626]',
      bg: 'bg-[#FEE2E2]',
      border: 'border-red-200',
    },
    info: {
      text: 'text-[#2563EB]',
      dot: 'bg-[#2563EB]',
      bg: 'bg-[#DBEAFE]',
      border: 'border-blue-200',
    },
    purple: {
      text: 'text-[#6C2BD9]',
      dot: 'bg-[#6C2BD9]',
      bg: 'bg-[#F3EEFF]',
      border: 'border-purple-200',
    },
    muted: {
      text: 'text-[#71717A]',
      dot: 'bg-[#A1A1AA]',
      bg: 'bg-[#F4F4F5]',
      border: 'border-zinc-200',
    },
  };

  const style = colorMap[type] || colorMap.muted;

  if (variant === 'pill') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${style.bg} ${style.text} ${style.border} ${className}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
        {text}
      </span>
    );
  }

  return (
    <div className={`inline-flex items-center gap-1.5 text-xs font-medium ${style.text} ${className}`}>
      <span className={`w-2 h-2 rounded-full ${style.dot}`} />
      <span>{text}</span>
    </div>
  );
}
