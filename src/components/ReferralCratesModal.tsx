import React, { useEffect, useState } from 'react';
import { X, Gift, Sparkles, Share2 } from 'lucide-react';
import { DopamineReferralCrates } from './DopamineReferralCrates';
import { getActiveTelegramId } from '../services/telegram';
import { api } from '../services/api';
import { playFeedback } from '../services/sound';
import { triggerHaptic } from '../utils/telegram';

interface ReferralCratesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardClaimed?: (newPower: number, newUsd: number) => void;
}

export const ReferralCratesModal: React.FC<ReferralCratesModalProps> = ({
  isOpen,
  onClose,
  onRewardClaimed,
}) => {
  const [referralLink, setReferralLink] = useState<string>(
    `https://t.me/teslaFarmbot?start=${getActiveTelegramId()}`
  );

  useEffect(() => {
    if (!isOpen) return;
    api.getReferrals().then((data) => {
      if (data?.referralLink) {
        let link = data.referralLink;
        if (link.includes('startapp=')) {
          link = link.replace('startapp=', 'start=');
        }
        setReferralLink(link);
      }
    }).catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    playFeedback('tap');
    triggerHaptic('light');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md p-0 sm:p-4 animate-in fade-in select-none">
      <div className="w-full max-w-sm sm:max-w-md h-[90dvh] max-h-[740px] bg-[#080d1a] border-t sm:border border-cyan-500/40 rounded-t-[30px] sm:rounded-3xl flex flex-col overflow-hidden shadow-[0_0_60px_rgba(6,182,212,0.25)] relative">
        {/* Mobile Drag Indicator */}
        <div className="w-10 h-1 bg-white/25 rounded-full mx-auto mt-2 -mb-1 sm:hidden shrink-0" />

        {/* Modal Top Header */}
        <div className="w-full px-4 py-3 bg-[#0d162a]/95 border-b border-[#1b2b4e] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 via-rose-500 to-purple-600 flex items-center justify-center shadow-[0_0_12px_rgba(245,158,11,0.5)]">
              <Gift className="w-4 h-4 text-white animate-bounce-slow" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-cyber font-black text-xs sm:text-sm text-white tracking-wider uppercase">
                  Dopamine Crate Campaign
                </h3>
                <span className="px-1.5 py-0.2 rounded-full bg-amber-400/20 text-amber-300 text-[9px] font-mono font-bold border border-amber-400/30">
                  LIVE
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-sans">
                1 Invite = 1 Crate (1k-5k Power Hook)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 active:scale-90 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-3 py-3 scrollbar-none overscroll-contain">
          <DopamineReferralCrates
            referralLink={referralLink}
            onRewardClaimed={(newPower, newUsd) => {
              if (onRewardClaimed) onRewardClaimed(newPower, newUsd);
            }}
          />
        </div>
      </div>
    </div>
  );
};
