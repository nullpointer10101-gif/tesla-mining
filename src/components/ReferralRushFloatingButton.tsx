import React from 'react';
import { Flame, Sparkles } from 'lucide-react';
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
    <div className="fixed right-2 sm:right-5 top-[54%] -translate-y-1/2 z-40 pointer-events-auto">
      <style>{`
        @keyframes rushFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        .animate-rush-float {
          animation: rushFloat 3s ease-in-out infinite;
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
        className="animate-rush-float group relative flex flex-col items-center justify-center w-14 h-16 sm:w-16 sm:h-[72px] rounded-2xl bg-gradient-to-b from-[#1a0b2e] via-[#120722] to-[#0a0414] border border-amber-400/50 shadow-[0_0_25px_rgba(245,158,11,0.45),0_0_45px_rgba(236,72,153,0.25)] hover:shadow-[0_0_32px_rgba(245,158,11,0.75)] hover:scale-105 active:scale-95 transition-all cursor-pointer overflow-visible"
      >
        {/* Ambient neon glow ring */}
        <span className="absolute -inset-0.5 rounded-2xl bg-gradient-to-tr from-amber-500/30 via-pink-500/30 to-cyan-400/30 blur-sm opacity-75 group-hover:opacity-100 transition-opacity pointer-events-none" />

        {/* Notification dot / claimable badge */}
        {availableCount > 0 ? (
          <span className="absolute -top-2 -left-2 z-20 min-w-[20px] h-5 px-1 rounded-full bg-gradient-to-r from-emerald-400 to-green-500 text-black text-[10px] font-black flex items-center justify-center shadow-[0_0_12px_rgba(16,185,129,0.9)] animate-bounce border border-white/40">
            {availableCount}
          </span>
        ) : (
          <span className="absolute -top-1.5 -right-1.5 z-20 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400 border border-black" />
          </span>
        )}

        <div className="relative z-10 flex flex-col items-center gap-0.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-pink-500 flex items-center justify-center shadow-lg shadow-amber-500/30">
            <Flame className="w-4 h-4 text-white fill-white/80" />
          </div>
          <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-pink-300 leading-tight mt-0.5">
            RUSH
          </span>
          <span className="text-[8px] font-bold text-cyan-300 flex items-center gap-0.5 leading-none">
            <Sparkles className="w-2.5 h-2.5 text-amber-300" /> GRAM
          </span>
        </div>
      </button>
    </div>
  );
};
