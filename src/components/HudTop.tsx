import React, { useState } from 'react';
import { Settings, Headphones, Gift, Copy, Check } from 'lucide-react';
import toast from 'react-hot-toast';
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
  const [copiedId, setCopiedId] = useState(false);
  const { setCrateModalOpen } = useUiStore();
  const activeUserId = getActiveTelegramId();

  const handleCopyUserId = () => {
    const idStr = String(activeUserId || '');
    if (!idStr) return;
    triggerHaptic('success');
    playFeedback('tap');
    try {
      navigator.clipboard?.writeText(idStr).catch(() => {});
      const ta = document.createElement('textarea');
      ta.value = idStr;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch {
      // ignore fallback errors
    }
    setCopiedId(true);
    toast.success(`User ID ${idStr} copied!`);
    setTimeout(() => setCopiedId(false), 2000);
  };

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
        className="w-full px-2 xs:px-3 sm:px-3.5 pt-2 pb-1 flex items-center justify-between gap-1.5 z-30 relative select-none"
        style={{ paddingTop: 'max(0.6rem, env(safe-area-inset-top, 0.6rem))' }}
      >
        {/* Left: Balance pill + Crates Campaign quick button */}
        <div className="flex items-center gap-1 xs:gap-1.5 min-w-0">
          <button
            type="button"
            onClick={handleOpenDeposit}
            className="flex items-center gap-1.5 xs:gap-2 px-2 xs:px-2.5 py-1 xs:py-1.5 rounded-pill hover:bg-[#200812] active:scale-95 transition-transform duration-150 shadow-glossy cursor-pointer min-w-0"
            style={{
              backgroundColor: 'rgba(24, 6, 14, 0.94)',
              borderRadius: '14px',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
            }}
          >
            {/* Small Cash / Coin Icon */}
            <div
              className="w-5 h-5 xs:w-6 xs:h-6 rounded-full flex items-center justify-center shrink-0"
              style={{
                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                borderRadius: '9999px',
              }}
            >
              <span className="text-white font-black font-game text-xs leading-none">$</span>
            </div>

            {/* Amount Display */}
            <div className="flex flex-col items-start leading-tight min-w-0">
              <span className="text-[7px] xs:text-[8px] font-cyber font-black text-slate-400 uppercase tracking-widest">
                BALANCE
              </span>
              <div className="flex items-baseline gap-1 font-cyber min-w-0">
                <span className="text-white font-extrabold text-[12px] xs:text-[14px] sm:text-[15px] tracking-tight tabular-nums truncate">
                  {usdBalance.toFixed(4)}
                </span>
                <span className="text-red-400 font-cyber font-bold text-[8px] xs:text-[9px] uppercase shrink-0">
                  {t.usd || 'USD'}
                </span>
              </div>
            </div>
          </button>

          {/* Compact Crate Campaign Quick Pill (Always Visible across all screens) */}
          <button
            type="button"
            onClick={handleOpenCrates}
            className="flex items-center gap-1 px-1.5 xs:px-2 py-1 xs:py-1.5 hover:bg-[#250d18] active:scale-95 transition-transform duration-150 cursor-pointer relative shrink-0"
            style={{
              backgroundColor: 'rgba(28, 8, 20, 0.96)',
              borderRadius: '12px',
              border: '1px solid rgba(245, 158, 11, 0.5)',
              boxShadow: '0 2px 8px rgba(245, 158, 11, 0.2)',
            }}
            title="Referral Mystery Crates (100 - 5,000 Power)"
          >
            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-400 to-rose-600 flex items-center justify-center shrink-0">
              <Gift className="w-3 h-3 text-white" />
            </div>
            <span className="font-cyber font-black text-[9px] xs:text-[10px] leading-none text-amber-200">
              5k⚡
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          </button>
        </div>

        {/* Right: Rounded-square dark translucent buttons (Support care + Language flag + Settings gear) */}
        <div className="flex items-center gap-1 xs:gap-1.5 shrink-0">
          {/* Support Care Button (@TeslaOfficalSupport) with Attention Red Dot */}
          <button
            type="button"
            onClick={handleOpenSupport}
            className="w-8 h-8 xs:w-8.5 xs:h-8.5 sm:w-9 sm:h-9 hover:bg-[#200812] active:scale-90 transition-transform duration-150 flex items-center justify-center cursor-pointer relative"
            style={{
              backgroundColor: 'rgba(24, 6, 14, 0.94)',
              borderRadius: '12px',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
            }}
            title="Customer Support (@TeslaOfficalSupport)"
          >
            <Headphones className="w-3.5 h-3.5 xs:w-4 xs:h-4 text-slate-300" />
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2 rounded-full bg-red-500 border border-[#060207]" />
          </button>

          {/* Flag Button */}
          <button
            type="button"
            onClick={handleOpenLanguage}
            className="w-8 h-8 xs:w-8.5 xs:h-8.5 sm:w-9 sm:h-9 hover:bg-[#200812] active:scale-90 transition-transform duration-150 flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: 'rgba(24, 6, 14, 0.94)',
              borderRadius: '12px',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
            }}
            title="Language"
          >
            <FlagIcon code={language} className="w-4.5 h-3.5 xs:w-5 xs:h-4 rounded-sm shadow-sm" />
          </button>

          {/* Settings Button */}
          <button
            type="button"
            onClick={handleOpenSettings}
            className="w-8 h-8 xs:w-8.5 xs:h-8.5 sm:w-9 sm:h-9 hover:bg-[#200812] active:scale-90 transition-transform duration-150 flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: 'rgba(24, 6, 14, 0.94)',
              borderRadius: '12px',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
            }}
            title="Settings"
          >
            <Settings className="w-3.5 h-3.5 xs:w-4 xs:h-4 text-slate-300" />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
          <div className="w-full max-w-[320px] bg-[#0c142c] border border-cyan-500/30 rounded-2xl p-4 text-white shadow-2xl space-y-4">
            <h3 className="font-game text-base text-center text-cyan-300 tracking-wide">
              SETTINGS
            </h3>
            <div className="space-y-3 font-label text-xs">
              {/* User ID with 1-Click Copy for Customer Support */}
              <button
                type="button"
                onClick={handleCopyUserId}
                className="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#070b18] border border-cyan-500/30 hover:border-cyan-400/60 active:scale-[0.98] transition-all cursor-pointer text-left"
              >
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                    {t.yourUserIdSupport || 'Your User ID (For Support)'}
                  </span>
                  <span className="font-mono text-sm font-black text-cyan-300 select-all truncate block">
                    {activeUserId}
                  </span>
                </div>
                <span className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-[10px] font-bold flex items-center gap-1 shrink-0">
                  {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId ? (t.copied || 'Copied') : (t.copyBtn || 'Copy')}</span>
                </span>
              </button>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04]">
                <span>{t.hapticFeedback || 'Haptic Vibration'}</span>
                <span className="text-emerald-400 font-bold">{t.enabledLabel || 'Enabled'}</span>
              </div>
              <div
                onClick={handleToggleSound}
                className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] cursor-pointer hover:bg-white/[0.08] transition-all"
              >
                <span>{t.soundEffects || 'Sound FX'}</span>
                <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${isSoundOn ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'}`}>
                  {isSoundOn ? (t.activeSoundLabel || 'Active 🔊') : (t.mutedSoundLabel || 'Muted 🔇')}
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
                  <span className="text-white font-medium">{t.customerSupport || 'Customer Support'}</span>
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
