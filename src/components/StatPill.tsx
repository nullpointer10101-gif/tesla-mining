import React from 'react';

interface StatPillProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  align?: 'left' | 'right';
}

export const StatPill: React.FC<StatPillProps> = ({
  label,
  value,
  icon,
  align = 'left',
}) => {
  return (
    <div
      className="flex-1 p-2 px-3 shadow-glossy backdrop-blur-md flex items-center gap-2.5 transition-all"
      style={{
        backgroundColor: 'rgba(12, 20, 44, 0.88)',
        borderRadius: '14px',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.15)',
      }}
    >
      {/* Icon with glowing aura */}
      <div
        className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#132247] to-[#1c3266] flex items-center justify-center shrink-0 shadow-inner"
        style={{ border: '1px solid rgba(56, 189, 248, 0.4)' }}
      >
        {icon}
      </div>

      {/* Label and Value */}
      <div className="flex flex-col min-w-0">
        <span className="text-[9px] font-label font-black text-slate-400 uppercase tracking-widest truncate">
          {label}
        </span>
        <span className="text-white font-game text-sm sm:text-base tracking-tight tabular-nums truncate">
          {typeof value === 'number'
            ? value.toLocaleString().replace(/,/g, ' ')
            : value}
        </span>
      </div>
    </div>
  );
};
