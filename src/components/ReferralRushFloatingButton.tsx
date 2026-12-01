import React from 'react';
import { Gift, Sparkles } from 'lucide-react';
import { triggerHaptic } from '../utils/telegram';
import { playFeedback } from '../services/sound';

interface ReferralRushFloatingButtonProps {
  onClick: () => void;
  availableCount?: number;
}

export const ReferralRushFloatingButton: React.FC<ReferralRushFloatingButtonProps> = ({
  onClick,
  availableCount = 0,
}) => {
  return (
    <div className="fixed right-2.5 sm:right-5 top-[42%] -translate-y-1/2 z-40 pointer-events-auto">
      <style>{`
        @keyframes rushFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-5px); }
        }
        @keyframes rushShimmer {
          0% { transform: translateX(-140%) skewX(-20deg); }
          100% { transform: translateX(220%) skewX(-20deg); }
        }
        .animate-rush-float {
          animation: rushFloat 2.8s ease-in-out infinite;
        }
        .animate-rush-shimmer {
          animation: rushShimmer 2.8s ease-in-out infinite;
        }
      `}</style>
      <button
        type="button"
        onClick={() => {
          triggerHaptic('medium');
          try {
            playFeedback('tab');
          } catch (_) {}
          onClick();
        }}
        aria-label="Open Referral Rush Campaign"
        className="animate-rush-float group relative flex items-center gap-1.5 pl-1.5 pr-2.5 py-1.5 rounded-full bg-[#120718]/95 backdrop-blur-md border border-amber-400/60 shadow-[0_0_22px_rgba(245,158,11,0.45),0_4px_15px_rgba(239,68,68,0.35)] hover:shadow-[0_0_30px_rgba(245,158,11,0.75)] hover:scale-105 active:scale-95 transition-all cursor-pointer overflow-hidden"
      >
        {/* Shimmer sweep */}
        <span className="animate-rush-shimmer absolute inset-y-0 w-8 bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

        {/* Notification badge */}
        {availableCount > 0 ? (
          <span className="absolute -top-1.5 -left-1 z-20 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-emerald-400 to-green-500 text-black text-[9px] font-black flex items-center justify-center shadow-[0_0_10px_rgba(16,185,129,0.9)] animate-bounce border border-white">
            {availableCount}
          </span>
        ) : (
          <span className="absolute top-0.5 right-1 z-20 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
        )}

        {/* 3D Glossy Icon */}
        <div className="relative z-10 w-8 h-8 rounded-full bg-gradient-to-br from-amber-300 via-orange-500 to-rose-600 flex items-center justify-center shadow-inner border border-amber-200/50 shrink-0">
          <Gift className="w-4 h-4 text-white drop-shadow" />
        </div>

        {/* Crisp Dopamine Text */}
        <div className="relative z-10 flex flex-col items-start text-left pr-0.5">
          <span className="text-[9px] font-black uppercase tracking-wider text-amber-300 leading-none">
            REFER &amp; WIN
          </span>
          <span className="text-[11px] font-black text-white flex items-center gap-0.5 leading-tight mt-0.5 drop-shadow">
            5.0 <span className="text-emerald-400">GRAM</span>
            <Sparkles className="w-2.5 h-2.5 text-amber-300" />
          </span>
        </div>
      </button>
    </div>
  );
};
