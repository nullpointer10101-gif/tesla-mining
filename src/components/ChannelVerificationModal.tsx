import React, { useState } from 'react';
import { ExternalLink, CheckCircle2, Zap, Shield, Sparkles, Send } from 'lucide-react';
import { api } from '../services/api';
import { TelegramService, getActiveTelegramId } from '../services/telegram';
import toast from 'react-hot-toast';

interface ChannelVerificationModalProps {
  isOpen: boolean;
  onClaimSuccess: () => void;
}

export const ChannelVerificationModal: React.FC<ChannelVerificationModalProps> = ({
  isOpen,
  onClaimSuccess,
}) => {
  const [clickedStartBot, setClickedStartBot] = useState(false);
  const [clickedChannel1, setClickedChannel1] = useState(false);
  const [clickedChannel2, setClickedChannel2] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);

  if (!isOpen) return null;

  const activeUid = getActiveTelegramId();

  const handleStartBot = () => {
    setClickedStartBot(true);
    TelegramService.openLink(`https://t.me/teslaFarmbot?start=${activeUid}`);
  };

  const handleOpenChannel1 = () => {
    setClickedChannel1(true);
    TelegramService.openLink('https://t.me/TeslaMiningPayouts');
  };

  const handleOpenChannel2 = () => {
    setClickedChannel2(true);
    TelegramService.openLink('https://t.me/+L4xApdSQJkA3N2Rl');
  };

  const canClaim = clickedStartBot && clickedChannel1 && clickedChannel2;

  const handleClaim = async () => {
    if (!canClaim || isClaiming) return;
    setIsClaiming(true);
    const toastId = toast.loading('Verifying membership & crediting 500 Power...');

    try {
      const uid = getActiveTelegramId();
      const res = await api.claimChannelBonus();
      if (res && res.success) {
        localStorage.setItem(`tesla_channel_bonus_claimed_${uid}`, 'true');
        localStorage.setItem('tesla_channel_bonus_claimed', 'true');
        toast.success('🎉 +500 Power Added to Your Mining Farm!', { id: toastId, duration: 4000 });
        onClaimSuccess();
      } else {
        toast.error(res?.error || 'Failed to claim bonus. Please try again.', { id: toastId });
      }
    } catch (err: any) {
      const uid = getActiveTelegramId();
      if (err?.response?.data?.alreadyClaimed) {
        localStorage.setItem(`tesla_channel_bonus_claimed_${uid}`, 'true');
        localStorage.setItem('tesla_channel_bonus_claimed', 'true');
        toast.success('Bonus already registered! Welcome aboard.', { id: toastId });
        onClaimSuccess();
      } else {
        toast.error(err?.response?.data?.error || 'Failed to verify. Please try again.', { id: toastId });
      }
    } finally {
      setIsClaiming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-gradient-to-b from-[#130616] via-[#0b030e] to-[#050106] border border-red-500/40 rounded-3xl p-6 shadow-[0_0_60px_rgba(239,68,68,0.35)] relative overflow-hidden text-center flex flex-col items-center">
        {/* Glow halo */}
        <div className="absolute -top-16 -left-16 w-36 h-36 bg-red-600/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -right-16 w-36 h-36 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Top Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-[11px] font-bold text-red-400 uppercase tracking-widest mb-3">
          <Shield className="w-3.5 h-3.5" /> 1-Time Verification
        </div>

        {/* Big Gift Icon */}
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-red-600 to-amber-500 p-0.5 shadow-[0_0_30px_rgba(239,68,68,0.6)] mb-3 flex items-center justify-center">
          <div className="w-full h-full bg-[#0a020d] rounded-2xl flex items-center justify-center">
            <Zap className="w-9 h-9 text-amber-400 animate-pulse" />
          </div>
        </div>

        {/* Heading */}
        <h2 className="text-xl font-black text-white tracking-wide">
          Unlock <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-amber-400">+500 Power</span>
        </h2>
        <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed max-w-xs">
          Join our 2 official channels below to activate your account and receive your free <strong className="text-amber-400">500 Power</strong> bonus!
        </p>

        {/* Channel Links Cards */}
        <div className="w-full space-y-2.5 my-4">
          {/* Step 1: Start Official Bot */}
          <button
            onClick={handleStartBot}
            type="button"
            className={`w-full p-3 rounded-2xl border transition-all flex items-center justify-between text-left cursor-pointer group ${
              clickedStartBot
                ? 'bg-emerald-950/20 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                : 'bg-white/[0.04] border-white/10 hover:border-cyan-500/40 hover:bg-white/[0.07]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                clickedStartBot ? 'bg-emerald-500/20 text-emerald-400' : 'bg-cyan-500/20 text-cyan-400'
              }`}>
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1">
                  1. Activate Telegram Bot
                </div>
                <div className="text-[10px] text-zinc-400">
                  Tap to Start @teslaFarmbot
                </div>
              </div>
            </div>

            <div>
              {clickedStartBot ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : (
                <div className="flex items-center gap-1 text-[11px] font-bold text-cyan-400 group-hover:text-cyan-300">
                  <span>Start</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          </button>

          {/* Channel 1 */}
          <button
            onClick={handleOpenChannel1}
            type="button"
            className={`w-full p-3 rounded-2xl border transition-all flex items-center justify-between text-left cursor-pointer group ${
              clickedChannel1
                ? 'bg-emerald-950/20 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                : 'bg-white/[0.04] border-white/10 hover:border-red-500/40 hover:bg-white/[0.07]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                clickedChannel1 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
              }`}>
                <Send className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1">
                  2. Official Payouts Channel
                </div>
                <div className="text-[10px] text-zinc-400">
                  @TeslaMiningPayouts
                </div>
              </div>
            </div>

            <div>
              {clickedChannel1 ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : (
                <div className="flex items-center gap-1 text-[11px] font-bold text-red-400 group-hover:text-red-300">
                  <span>Join</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          </button>

          {/* Channel 2 (Private Channel - Join Request) */}
          <button
            onClick={handleOpenChannel2}
            type="button"
            className={`w-full p-3 rounded-2xl border transition-all flex items-center justify-between text-left cursor-pointer group ${
              clickedChannel2
                ? 'bg-emerald-950/20 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                : 'bg-white/[0.04] border-white/10 hover:border-red-500/40 hover:bg-white/[0.07]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                clickedChannel2 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
              }`}>
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1">
                  3. VIP Channel (Send Request)
                </div>
                <div className="text-[10px] text-amber-400/90">
                  Private Channel • Tap to Send Request
                </div>
              </div>
            </div>

            <div>
              {clickedChannel2 ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : (
                <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 group-hover:text-amber-300">
                  <span>Request</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          </button>
        </div>

        {/* Claim Button - ONLY SHOWS ONCE USER CLICKS BOTH LINKS */}
        {canClaim ? (
          <button
            onClick={handleClaim}
            disabled={isClaiming}
            type="button"
            className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-red-600 via-amber-600 to-emerald-500 text-white font-black text-sm tracking-wider shadow-[0_0_30px_rgba(239,68,68,0.5)] hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer animate-in zoom-in-95 duration-200"
          >
            <Zap className={`w-5 h-5 ${isClaiming ? 'animate-spin' : 'animate-bounce'}`} />
            {isClaiming ? 'VERIFYING...' : 'CLAIM 500 POWER NOW ✨'}
          </button>
        ) : (
          <div className="w-full py-3 px-4 rounded-xl bg-white/[0.02] border border-white/5 text-[11px] font-mono text-zinc-500">
            ⚠️ Tap both channels above to unlock the Claim button
          </div>
        )}
      </div>
    </div>
  );
};
