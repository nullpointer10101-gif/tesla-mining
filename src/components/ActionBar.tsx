import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { triggerHaptic } from '../utils/telegram';
import { playFeedback } from '../services/sound';

interface ActionBarProps {
  onSellTokens: () => void;
  onUpgradeAgent: () => void;
  isMining: boolean;
  timeLeftSeconds: number;
  formatCountdown: (seconds: number) => string;
  onTimerClick: () => void;
  liveTokens: number;
  power: number;
  hasClaimedSession?: boolean;
}

export const ActionBar: React.FC<ActionBarProps> = ({
  onSellTokens,
  onUpgradeAgent,
  isMining,
  timeLeftSeconds,
  formatCountdown,
  onTimerClick,
  liveTokens,
  power,
  hasClaimedSession = false,
}) => {
  const isReadyToClaim = !isMining || timeLeftSeconds <= 0;

  // Click ripple/flash states
  const [clickedBtn, setClickedBtn] = useState<'sell' | 'upgrade' | 'timer' | null>(null);

  const handleSellClick = () => {
    playFeedback('tap');
    setClickedBtn('sell');
    setTimeout(() => setClickedBtn(null), 400);
    onSellTokens();
  };

  const handleUpgradeClick = () => {
    playFeedback('tab');
    setClickedBtn('upgrade');
    setTimeout(() => setClickedBtn(null), 400);
    onUpgradeAgent();
  };

  const handleTimerClick = () => {
    playFeedback('success');
    setClickedBtn('timer');
    setTimeout(() => setClickedBtn(null), 400);
    onTimerClick();
  };

  return (
    <div className="w-full max-w-[440px] mx-auto px-2.5 xs:px-3 sm:px-3.5 pb-2 pt-0.5 xs:pt-1 flex flex-col space-y-2 xs:space-y-2.5 select-none z-20 shrink-0">
      {/* 1. Purple Promo Banner (Exact Match to Image 2: "SALE! 79h. 56min. Upgrade bonus up to 200%") */}
      <motion.div
        whileTap={{ scale: 0.97, y: 1 }}
        onClick={handleUpgradeClick}
        className="relative w-full rounded-[16px] sm:rounded-[18px] px-2.5 xs:px-3 py-1.5 xs:py-2 flex items-center justify-between cursor-pointer overflow-hidden shadow-lg border border-white/20"
        style={{
          background: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 50%, #c084fc 100%)',
          boxShadow: '0 4px 18px rgba(147, 51, 234, 0.42), inset 0 1px 1px rgba(255, 255, 255, 0.4)',
        }}
      >
        {/* Left Side: Microchip Icon Badge + Text */}
        <div className="flex items-center gap-2 xs:gap-2.5 min-w-0">
          {/* Exact Microchip with Lightning Bolt Vector Icon matching Image 2 */}
          <div
            className="w-8 h-8 xs:w-9 xs:h-9 sm:w-10 sm:h-10 rounded-[10px] sm:rounded-[12px] flex items-center justify-center shrink-0 shadow-inner relative"
            style={{
              background: 'linear-gradient(145deg, #6366f1 0%, #4f46e5 100%)',
              border: '1.5px solid rgba(255, 255, 255, 0.35)',
              boxShadow: 'inset 0 1px 2px rgba(255, 255, 255, 0.4), 0 2px 6px rgba(0, 0, 0, 0.3)',
            }}
          >
            <svg viewBox="0 0 32 32" className="w-5 h-5 xs:w-5.5 xs:h-5.5 sm:w-6 sm:h-6 text-white fill-current">
              {/* Top Pins */}
              <rect x="9" y="2" width="2" height="3" rx="1" />
              <rect x="15" y="2" width="2" height="3" rx="1" />
              <rect x="21" y="2" width="2" height="3" rx="1" />
              {/* Bottom Pins */}
              <rect x="9" y="27" width="2" height="3" rx="1" />
              <rect x="15" y="27" width="2" height="3" rx="1" />
              <rect x="21" y="27" width="2" height="3" rx="1" />
              {/* Left Pins */}
              <rect x="2" y="9" width="3" height="2" rx="1" />
              <rect x="2" y="15" width="3" height="2" rx="1" />
              <rect x="2" y="21" width="3" height="2" rx="1" />
              {/* Right Pins */}
              <rect x="27" y="9" width="3" height="2" rx="1" />
              <rect x="27" y="15" width="3" height="2" rx="1" />
              <rect x="27" y="21" width="3" height="2" rx="1" />
              {/* Main Chip Body */}
              <rect x="5" y="5" width="22" height="22" rx="4" fill="white" />
              {/* Cutout Lightning Bolt */}
              <polygon
                points="17,7 10,17 15,17 14,25 22,14 17,14"
                fill="#4f46e5"
              />
            </svg>
          </div>

          <div className="flex flex-col text-left min-w-0">
            <span className="font-cyber font-black text-white text-sm xs:text-base sm:text-lg tracking-wider leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
              SALE!
            </span>
            <span className="text-[10px] xs:text-[11px] sm:text-xs font-sans font-semibold text-white/95 mt-0.5 tracking-tight truncate drop-shadow-sm">
              Upgrade bonus up to 200%
            </span>
          </div>
        </div>

        {/* Right Side: Promo Expiration */}
        <div className="text-right pl-1.5 xs:pl-2 shrink-0">
          <span className="text-[11px] xs:text-xs sm:text-sm font-cyber font-bold text-white/90 tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]">
            79h. 56min.
          </span>
        </div>

        {/* Ambient Shimmer Sweep */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full animate-[shimmer_3s_infinite] pointer-events-none" />
      </motion.div>

      {/* 2. Main Consolidated Console Card (Matching Image 2) */}
      <div
        className="w-full rounded-[18px] sm:rounded-[22px] p-2.5 xs:p-3 sm:p-4 space-y-2 xs:space-y-2.5 sm:space-y-3"
        style={{
          background: '#16171f',
          border: '1px solid #282a36',
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.7), inset 0 1px 1px rgba(255, 255, 255, 0.08)',
        }}
      >
        {/* Top: Chunky 3D Green Timer Button (e.g. 02:39:36 / CLAIM) */}
        <motion.button
          type="button"
          onClick={handleTimerClick}
          whileTap={{ scale: 0.96, y: 3 }}
          transition={{ type: 'spring', stiffness: 500, damping: 25 }}
          className={`relative w-full h-[46px] xs:h-[50px] sm:h-[54px] rounded-[12px] sm:rounded-[14px] flex items-center justify-center cursor-pointer btn-3d-timer overflow-hidden select-none ${
            isReadyToClaim ? 'animate-pulse' : ''
          }`}
        >
          {/* Click pulse wave */}
          <AnimatePresence>
            {clickedBtn === 'timer' && (
              <motion.span
                initial={{ scale: 0.2, opacity: 0.8 }}
                animate={{ scale: 2.2, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="absolute inset-0 rounded-full bg-white/40 pointer-events-none"
              />
            )}
          </AnimatePresence>

          {isMining && timeLeftSeconds > 0 ? (
            <span className="font-cyber font-bold text-xl xs:text-2xl sm:text-3xl tracking-widest text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)] tabular-nums">
              {formatCountdown(timeLeftSeconds)}
            </span>
          ) : !hasClaimedSession && liveTokens > 0 ? (
            <div className="flex items-center gap-1.5 xs:gap-2">
              <Sparkles className="w-4 h-4 xs:w-5 xs:h-5 text-white animate-spin-slow" />
              <span className="font-cyber font-bold text-lg xs:text-xl sm:text-2xl tracking-wider text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]">
                CLAIM
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 xs:gap-2">
              <Sparkles className="w-4 h-4 xs:w-5 xs:h-5 text-amber-300 animate-pulse" />
              <span className="font-cyber font-bold text-lg xs:text-xl sm:text-2xl tracking-wider text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]">
                START (6h)
              </span>
            </div>
          )}
        </motion.button>

        {/* Middle: Tokens and Power Inset Display Boxes */}
        <div className="grid grid-cols-2 gap-2 xs:gap-3 sm:gap-4">
          {/* Left: Tokens Column */}
          <div className="flex flex-col items-center min-w-0">
            <span className="text-xs xs:text-sm sm:text-base font-cyber font-bold text-slate-100 mb-0.5 xs:mb-1 tracking-wide">
              Tokens
            </span>
            <div
              className="w-full h-[40px] xs:h-[44px] sm:h-[50px] rounded-[10px] sm:rounded-[14px] flex items-center justify-center px-1.5 xs:px-2"
              style={{
                background: '#0c0d12',
                border: '1px solid #232431',
                boxShadow: 'inset 0 2px 6px rgba(0, 0, 0, 0.85)',
              }}
            >
              <span className="font-cyber text-[13px] xs:text-base sm:text-lg text-white font-extrabold tracking-tight tabular-nums truncate drop-shadow-sm">
                {liveTokens.toFixed(5)}
              </span>
            </div>
          </div>

          {/* Right: Power Column */}
          <div className="flex flex-col items-center min-w-0">
            <span className="text-xs xs:text-sm sm:text-base font-cyber font-bold text-slate-100 mb-0.5 xs:mb-1 tracking-wide">
              Power
            </span>
            <div
              className="w-full h-[40px] xs:h-[44px] sm:h-[50px] rounded-[10px] sm:rounded-[14px] flex items-center justify-center px-1.5 xs:px-2"
              style={{
                background: '#0c0d12',
                border: '1px solid #232431',
                boxShadow: 'inset 0 2px 6px rgba(0, 0, 0, 0.85)',
              }}
            >
              <span className="font-cyber text-[13px] xs:text-base sm:text-lg text-white font-extrabold tracking-tight tabular-nums truncate drop-shadow-sm">
                {power.toLocaleString().replace(/,/g, ' ')}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom: SELL TOKENS (Sky Blue) & UPGRADE AGENT (Royal Purple) 3D Buttons */}
        <div className="grid grid-cols-2 gap-2 xs:gap-3 sm:gap-4">
          {/* SELL TOKENS (Vibrant Sky Blue 3D Button) */}
          <motion.button
            type="button"
            onClick={handleSellClick}
            whileTap={{ scale: 0.95, y: 3 }}
            transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            className="relative h-[52px] xs:h-[58px] sm:h-[64px] rounded-[12px] sm:rounded-[14px] flex flex-col items-center justify-center cursor-pointer btn-3d-sell overflow-hidden select-none"
          >
            {/* Click ripple animation */}
            <AnimatePresence>
              {clickedBtn === 'sell' && (
                <motion.span
                  initial={{ scale: 0.3, opacity: 0.8 }}
                  animate={{ scale: 2.5, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="absolute inset-0 rounded-full bg-white/40 pointer-events-none"
                />
              )}
            </AnimatePresence>

            <span className="font-cyber font-black text-xs xs:text-sm sm:text-base uppercase text-white leading-tight tracking-wider drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
              SELL
            </span>
            <span className="font-cyber font-black text-xs xs:text-sm sm:text-base uppercase text-white leading-tight tracking-wider drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
              TOKENS
            </span>
          </motion.button>

          {/* UPGRADE AGENT (Vibrant Royal Purple 3D Button) */}
          <motion.button
            type="button"
            onClick={handleUpgradeClick}
            whileTap={{ scale: 0.95, y: 3 }}
            transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            className="relative h-[52px] xs:h-[58px] sm:h-[64px] rounded-[12px] sm:rounded-[14px] flex flex-col items-center justify-center cursor-pointer btn-3d-upgrade overflow-hidden select-none"
          >
            {/* Click ripple animation */}
            <AnimatePresence>
              {clickedBtn === 'upgrade' && (
                <motion.span
                  initial={{ scale: 0.3, opacity: 0.8 }}
                  animate={{ scale: 2.5, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="absolute inset-0 rounded-full bg-white/40 pointer-events-none"
                />
              )}
            </AnimatePresence>

            <span className="font-cyber font-black text-xs xs:text-sm sm:text-base uppercase text-white leading-tight tracking-wider drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
              UPGRADE
            </span>
            <span className="font-cyber font-black text-xs xs:text-sm sm:text-base uppercase text-white leading-tight tracking-wider drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
              AGENT
            </span>
          </motion.button>
        </div>
      </div>
    </div>
  );
};
