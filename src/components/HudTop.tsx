import React, { useState } from 'react';
import { Settings, Headphones, Gift } from 'lucide-react';
import { FlagIcon } from './FlagIcon';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic, TelegramService } from '../utils/telegram';
import { getActiveTelegramId } from '../services/telegram';
import { sound, playFeedback } from '../services/sound';
import { useUiStore } from '../store/uiStore';

interface HudTopProps {
  usdBalance: number;
  onOpenDeposit: () => void;
  onRefresh?: () => void;
  onOpenAdmin?: () => void;
  onOpenCrates?: () => void;
  announcement?: { active: boolean; message: string; type?: string; link?: string };
}

export const HudTop: React.FC<HudTopProps> = ({
  usdBalance,
  onOpenDeposit,
  onOpenAdmin,
  onOpenCrates,
  announcement,
}) => {
  const { language, setIsLanguageModalOpen, t } = useLanguage();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSoundOn, setIsSoundOn] = useState<boolean>(sound.isEnabled());
  const { setCrateModalOpen } = useUiStore();

  const handleOpenCrates = () => {
    playFeedback('success');
    triggerHaptic('light');
    if (onOpenCrates) {
      onOpenCrates();
    } else {
      setCrateModalOpen(true);
    }
  };

  const handleOpenDeposit = () => {
    playFeedback('tap');
    onOpenDeposit();
  };

  const handleOpenSupport = () => {
    playFeedback('tap');
    TelegramService.openLink('https://t.me/TeslaOfficalSupport');
  };

  const handleOpenLanguage = () => {
    playFeedback('tap');
    setIsLanguageModalOpen(true);
  };

  const handleOpenSettings = () => {
    playFeedback('tap');
    setIsSettingsOpen(true);
  };

  const handleToggleSound = () => {
    const next = sound.toggle();
    setIsSoundOn(next);
    if (next) sound.tap();
  };

  return (
    <>
      <header
        className="w-full px-2.5 xs:px-3 sm:px-3.5 pt-2 pb-1 flex items-center justify-between z-30 relative select-none"
        style={{ paddingTop: 'max(0.6rem, env(safe-area-inset-top, 0.6rem))' }}
      >
        {/* Left: Balance pill + Crates Campaign quick button */}
        <div className="flex items-center gap-1.5 xs:gap-2">
          <button
            type="button"
            onClick={handleOpenDeposit}
            className="flex items-center gap-1.5 xs:gap-2 px-2 xs:px-2.5 py-1 xs:py-1.5 rounded-pill hover:bg-[#200812] active:scale-95 transition-all duration-150 shadow-glossy cursor-pointer backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(24, 6, 14, 0.88)',
              borderRadius: '14px',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.15)',
            }}
          >
            {/* Small Cash / Coin Icon */}
            <div
              className="w-5 h-5 xs:w-6 xs:h-6 rounded-full flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(239,68,68,0.5)]"
              style={{
                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                borderRadius: '9999px',
              }}
            >
              <span className="text-white font-black font-game text-xs leading-none">$</span>
            </div>

            {/* Amount Display */}
            <div className="flex flex-col items-start leading-tight">
              <span className="text-[7px] xs:text-[8px] font-cyber font-black text-slate-400 uppercase tracking-widest">
                BALANCE
              </span>
              <div className="flex items-baseline gap-1 font-cyber">
                <span className="text-white font-extrabold text-[12px] xs:text-[14px] sm:text-[15px] tracking-tight tabular-nums">
                  {usdBalance.toFixed(4)}
                </span>
                <span className="text-red-400 font-cyber font-bold text-[8px] xs:text-[9px] uppercase">
                  {t.usd || 'USD'}
                </span>
              </div>
            </div>
          </button>

          {/* Compact Crate Campaign Quick Pill (Always Visible across all screens) */}
          <button
            type="button"
            onClick={handleOpenCrates}
            className="flex items-center gap-1 px-1.5 xs:px-2 py-1 xs:py-1.5 hover:bg-[#250d18] active:scale-95 transition-all duration-150 shadow-glossy cursor-pointer backdrop-blur-md relative group shrink-0"
            style={{
              backgroundColor: 'rgba(28, 8, 20, 0.92)',
              borderRadius: '12px',
              border: '1px solid rgba(245, 158, 11, 0.5)',
              boxShadow: '0 2px 10px rgba(245, 158, 11, 0.25)',
            }}
            title="Referral Mystery Crates (1k - 5k Power)"
          >
            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-400 to-rose-600 flex items-center justify-center shrink-0 shadow-[0_0_8px_rgba(245,158,11,0.6)]">
              <Gift className="w-3 h-3 text-white animate-bounce-slow" />
            </div>
            <span className="text-white font-cyber font-black text-[9px] xs:text-[10px] leading-none text-amber-200">
              1k-5k⚡
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
          </button>
        </div>

        {/* Right: Rounded-square dark translucent buttons (Support care + Language flag + Settings gear) */}
        <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2">
          {/* Support Care Button (@TeslaOfficalSupport) with Attention Red Dot */}
          <button
            type="button"
            onClick={handleOpenSupport}
            className="w-8 h-8 xs:w-8.5 xs:h-8.5 sm:w-9 sm:h-9 hover:bg-[#200812] active:scale-90 transition-all duration-150 flex items-center justify-center shadow-glossy cursor-pointer backdrop-blur-md group relative"
            style={{
              backgroundColor: 'rgba(24, 6, 14, 0.88)',
              borderRadius: '12px',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.15)',
            }}
            title="Customer Support (@TeslaOfficalSupport)"
          >
            <Headphones className="w-3.5 h-3.5 xs:w-4 xs:h-4 text-slate-300 group-hover:text-cyan-400 group-hover:scale-110 transition-all duration-150" />
            {/* Pulsing Red Attention Dot */}
            <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 border border-[#060207] shadow-[0_0_6px_rgba(239,68,68,0.9)]" />
            </span>
          </button>

          {/* Flag Button */}
          <button
            type="button"
            onClick={handleOpenLanguage}
            className="w-8 h-8 xs:w-8.5 xs:h-8.5 sm:w-9 sm:h-9 hover:bg-[#200812] active:scale-90 transition-all duration-150 flex items-center justify-center shadow-glossy cursor-pointer backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(24, 6, 14, 0.88)',
              borderRadius: '12px',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.15)',
            }}
            title="Language"
          >
            <FlagIcon code={language} className="w-4.5 h-3.5 xs:w-5 xs:h-4 rounded-sm shadow-sm" />
          </button>

          {/* Settings Button */}
          <button
            type="button"
            onClick={handleOpenSettings}
            className="w-8 h-8 xs:w-8.5 xs:h-8.5 sm:w-9 sm:h-9 hover:bg-[#200812] active:scale-90 transition-all duration-150 flex items-center justify-center shadow-glossy cursor-pointer backdrop-blur-md group"
            style={{
              backgroundColor: 'rgba(24, 6, 14, 0.88)',
              borderRadius: '12px',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.15)',
            }}
            title="Settings"
          >
            <Settings className="w-3.5 h-3.5 xs:w-4 xs:h-4 text-slate-300 group-hover:rotate-45 group-hover:text-red-400 transition-all duration-200" />
          </button>
        </div>
      </header>

      {/* Live In-App Announcement Banner (if configured by admin) */}
      {announcement?.active && announcement.message && (
        <div className="w-full px-3.5 pt-1 pb-1 z-20">
          <div
            onClick={() => {
              if (announcement.link) {
                TelegramService.openLink(announcement.link);
              }
            }}
            className="w-full px-3 py-1.5 rounded-xl bg-gradient-to-r from-red-950/80 via-red-900/60 to-amber-950/80 border border-red-500/40 text-white text-[11px] font-bold flex items-center justify-between shadow-lg cursor-pointer animate-in fade-in"
          >
            <div className="flex items-center gap-2 truncate">
              <span className="p-0.5 rounded bg-red-500 text-white text-[9px] font-mono px-1">ALERT</span>
              <span className="truncate">{announcement.message}</span>
            </div>
            {announcement.link && (
              <span className="text-[10px] text-red-300 font-mono ml-2 shrink-0 underline">
                View &rarr;
              </span>
            )}
          </div>
        </div>
      )}

      {/* Simple Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in">
          <div className="w-full max-w-[320px] bg-[#0c142c] border border-cyan-500/30 rounded-2xl p-4 text-white shadow-2xl space-y-4">
            <h3 className="font-game text-base text-center text-cyan-300 tracking-wide">
              SETTINGS
            </h3>
            <div className="space-y-3 font-label text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04]">
                <span>Haptic Vibration</span>
                <span className="text-emerald-400 font-bold">Enabled</span>
              </div>
              <div
                onClick={handleToggleSound}
                className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] cursor-pointer hover:bg-white/[0.08] transition-all"
              >
                <span>Sound FX</span>
                <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${isSoundOn ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'}`}>
                  {isSoundOn ? 'Active 🔊' : 'Muted 🔇'}
                </span>
              </div>

              {/* Official 24/7 Support Desk */}
              <div
                onClick={() => {
                  playFeedback('tap');
                  setIsSettingsOpen(false);
                  TelegramService.openLink('https://t.me/TeslaOfficalSupport');
                }}
                className="flex items-center justify-between p-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 cursor-pointer transition-all"
              >
                <div className="flex items-center gap-2">
                  <Headphones className="w-4 h-4 text-cyan-400" />
                  <span className="text-white font-medium">Customer Support</span>
                </div>
                <span className="font-mono text-[10px] text-cyan-300 font-bold bg-cyan-500/20 px-2 py-0.5 rounded">
                  @TeslaOfficalSupport
                </span>
              </div>
            </div>
            <button
              onClick={() => {
                playFeedback('tap');
                setIsSettingsOpen(false);
              }}
              className="w-full py-2.5 rounded-xl font-game text-white text-xs bg-slate-800 hover:bg-slate-700 active:scale-95 transition-all border border-slate-600"
            >
              CLOSE
            </button>
          </div>
        </div>
      )}
    </>
  );
};
