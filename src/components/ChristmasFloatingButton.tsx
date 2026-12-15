import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { triggerHaptic } from '../utils/telegram';
import { playFeedback } from '../services/sound';
import { useLanguage } from '../i18n/LanguageContext';

// 10-day Christmas campaign window (Dec 15 – Dec 25, 2026 UTC)
export const CHRISTMAS_CAMPAIGN_END_MS = Date.UTC(2026, 11, 25, 23, 59, 59);

interface ChristmasFloatingButtonProps {
  onClick: () => void;
}

export const ChristmasFloatingButton: React.FC<ChristmasFloatingButtonProps> = ({ onClick }) => {
  const { t } = useLanguage();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  if (now >= CHRISTMAS_CAMPAIGN_END_MS) return null;

  const daysLeft = Math.max(1, Math.ceil((CHRISTMAS_CAMPAIGN_END_MS - now) / (1000 * 60 * 60 * 24)));

  return (
    <div className="fixed right-2.5 sm:right-5 top-[55%] -translate-y-1/2 z-40 pointer-events-auto">
      <style>{`
        @keyframes santaOrbFloat {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-6px) scale(1.04); }
        }
        @keyframes santaPulseRing {
          0% { transform: scale(0.92); opacity: 0.8; }
          70% { transform: scale(1.25); opacity: 0; }
          100% { transform: scale(1.25); opacity: 0; }
        }
        .animate-santa-orb {
          animation: santaOrbFloat 2.5s ease-in-out infinite;
        }
        .animate-santa-ring {
          animation: santaPulseRing 2s cubic-bezier(0.24, 0, 0.38, 1) infinite;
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
        aria-label="Open Christmas 50% ROI Campaign"
        className="animate-santa-orb group relative flex flex-col items-center cursor-pointer select-none active:scale-90 transition-transform"
      >
        <span className="animate-santa-ring absolute top-0 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full border-2 border-red-400 pointer-events-none" />

        {/* 7D Countdown Badge */}
        <span className="absolute -top-1.5 -right-1 z-20 px-1.5 h-5 rounded-full bg-gradient-to-b from-emerald-300 to-emerald-500 text-black text-[9px] font-black flex items-center justify-center shadow-[0_0_12px_rgba(16,185,129,0.9)] border-2 border-[#09030c]">
          {daysLeft}D
        </span>

        {/* Festive Santa Orb */}
        <div className="relative w-12 h-12 rounded-full bg-gradient-to-b from-amber-300 via-red-500 to-rose-700 p-[2px] shadow-[0_0_24px_rgba(239,68,68,0.75),0_0_38px_rgba(16,185,129,0.35)]">
          <div className="w-full h-full rounded-full bg-gradient-to-b from-red-500 via-red-600 to-rose-800 flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-x-1 top-0.5 h-3 rounded-full bg-white/40 blur-[1px]" />
            <span className="text-2xl leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">🎅</span>
          </div>
        </div>

        {/* Floating Ribbon Pill */}
        <div className="-mt-2 relative z-10 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#2b070e] via-[#12291c] to-[#2b070e] border border-amber-300/80 shadow-[0_4px_12px_rgba(0,0,0,0.85)] flex items-center gap-0.5">
          <Sparkles className="w-2.5 h-2.5 text-amber-300" />
          <span className="text-[9px] font-black tracking-wide text-amber-200 whitespace-nowrap">
            {t.xmasFloatingRoi || '100% ROI'}
          </span>
        </div>
      </button>
    </div>
  );
};
