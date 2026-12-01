import React from 'react';
import { Trophy, Sparkles } from 'lucide-react';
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
    <div className="fixed right-2.5 sm:right-5 top-[41%] -translate-y-1/2 z-40 pointer-events-auto">
      <style>{`
        @keyframes rushOrbFloat {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-6px) scale(1.03); }
        }
        @keyframes rushPulseRing {
          0% { transform: scale(0.92); opacity: 0.75; }
          70% { transform: scale(1.22); opacity: 0; }
          100% { transform: scale(1.22); opacity: 0; }
        }
        .animate-rush-orb {
          animation: rushOrbFloat 2.6s ease-in-out infinite;
        }
        .animate-rush-ring {
          animation: rushPulseRing 2s cubic-bezier(0.24, 0, 0.38, 1) infinite;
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
        className="animate-rush-orb group relative flex flex-col items-center cursor-pointer select-none active:scale-90 transition-transform"
      >
        {/* Expanding neon pulse ring */}
        <span className="animate-rush-ring absolute top-0 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full border-2 border-amber-400 pointer-events-none" />

        {/* Notification badge */}
        {availableCount > 0 && (
          <span className="absolute -top-1.5 -left-1 z-20 min-w-[20px] h-5 px-1 rounded-full bg-gradient-to-b from-emerald-300 to-emerald-500 text-black text-[10px] font-black flex items-center justify-center shadow-[0_0_12px_rgba(16,185,129,0.9)] animate-bounce border-2 border-[#09030c]">
            {availableCount}
          </span>
        )}

        {/* Glowing 3D Orb */}
        <div className="relative w-12 h-12 rounded-full bg-gradient-to-b from-amber-300 via-orange-500 to-rose-600 p-[2px] shadow-[0_0_24px_rgba(245,158,11,0.7),0_0_40px_rgba(244,63,94,0.45)]">
          <div className="w-full h-full rounded-full bg-gradient-to-b from-amber-400 via-orange-500 to-red-600 flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-x-1 top-0.5 h-3 rounded-full bg-white/40 blur-[1px]" />
            <Trophy className="w-6 h-6 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" />
          </div>
        </div>

        {/* Floating Ribbon Pill */}
        <div className="-mt-2 relative z-10 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#1a0826] via-[#2a0a2e] to-[#1a0826] border border-amber-400/80 shadow-[0_4px_12px_rgba(0,0,0,0.8)] flex items-center gap-0.5">
          <Sparkles className="w-2.5 h-2.5 text-amber-300" />
          <span className="text-[9px] font-black tracking-wide text-amber-200 whitespace-nowrap">
            5 GRAM
          </span>
        </div>
      </button>
    </div>
  );
};
