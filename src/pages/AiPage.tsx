import React, { useState, useEffect } from 'react';
import { Power, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { Scene } from '../components/Scene';
import { ActionBar } from '../components/ActionBar';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic } from '../utils/telegram';

interface AiPageProps {
  tokens: number;
  power: number;
  isAgentActive: boolean;
  agentExpiresAt?: number;
  onStartAgent: () => void;
  onUpgradeAgent: () => void;
  onSuccess: () => void;
  onExpire?: () => void;
}

export const AiPage: React.FC<AiPageProps> = ({
  tokens,
  power,
  isAgentActive,
  agentExpiresAt,
  onStartAgent,
  onUpgradeAgent,
  onSuccess,
  onExpire,
}) => {
  const { t } = useLanguage();
  const [liveTokens, setLiveTokens] = useState<number>(tokens);
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [isSelling, setIsSelling] = useState(false);

  // Sync token balance from props (never overwrite with a lower value during an active session)
  useEffect(() => {
    setLiveTokens(prev => Math.max(prev, tokens));
  }, [tokens]);

  // Countdown calculation (seconds remaining)
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(() => {
    if (!isAgentActive || !agentExpiresAt) return 0;
    const diff = Math.floor((agentExpiresAt - Date.now()) / 1000);
    return diff > 0 ? diff : 0;
  });

  useEffect(() => {
    const calc = () => {
      if (!isAgentActive || !agentExpiresAt) return 0;
      const diff = Math.floor((agentExpiresAt - Date.now()) / 1000);
      return diff > 0 ? diff : 0;
    };

    const initial = calc();
    setTimeLeftSeconds(initial);

    if (!isAgentActive || initial <= 0) return;

    const timer = setInterval(() => {
      const remaining = calc();
      if (remaining <= 0) {
        setTimeLeftSeconds(0);
        onExpire?.();
      } else {
        setTimeLeftSeconds(remaining);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isAgentActive, agentExpiresAt, onExpire]);

  // Format total seconds into HH:MM:SS format (e.g. 05:54:55 or 07:54:55)
  const formatCountdown = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  };

  // Real-time ticking tokens based on active power (only ticks when mining is active)
  useEffect(() => {
    if (!isAgentActive || timeLeftSeconds <= 0) return;
    const tokensPerSec = (power || 100) * ((3000 / 30000) / 86400);
    const interval = setInterval(() => {
      setLiveTokens((prev) => prev + tokensPerSec / 10);
    }, 100);
    return () => clearInterval(interval);
  }, [isAgentActive, timeLeftSeconds, power]);

  const handleSellTokens = async () => {
    if (liveTokens <= 0) {
      triggerHaptic('error');
      toast.error('No tokens to exchange yet.');
      return;
    }

    const prevTokens = liveTokens;
    // 1. OPTIMISTIC UPDATE: Update UI instantly without network lag
    setLiveTokens(0);
    setIsSellModalOpen(false);
    triggerHaptic('success');
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    toast.success(t.swapSuccess || 'Tokens successfully swapped to USD!');

    try {
      setIsSelling(true);
      await api.sellTokens(undefined, prevTokens);
      onSuccess();
    } catch (e: any) {
      // Rollback on failure
      setLiveTokens(prevTokens);
      triggerHaptic('error');
      toast.error(e.response?.data?.error || 'Failed to sell tokens');
    } finally {
      setIsSelling(false);
    }
  };

  // Exact 100 Tokens = 0.01 USD => 1 Token = 0.0001 USD
  const usdValueFromTokens = liveTokens * 0.0001;

  const [hasClaimedSession, setHasClaimedSession] = useState(false);

  const handleAgentButtonClick = () => {
    if (isAgentActive && timeLeftSeconds > 0) {
      triggerHaptic('light');
      toast(`${t.miningActiveToast || 'Mining Active'}: ${formatCountdown(timeLeftSeconds)}! ⚡`, {
        icon: '⚡',
        style: {
          background: '#064e3b',
          color: '#34d399',
          border: '1px solid #059669',
        },
      });
      return;
    }

    // If session ended and not claimed yet, first click is CLAIM
    if (!hasClaimedSession && liveTokens > 0) {
      triggerHaptic('success');
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#f59e0b', '#10b981', '#38bdf8'],
      });
      toast.success(`Claimed ${liveTokens.toFixed(4)} Tokens! Tap START to begin next 6h cycle.`, {
        icon: '✨',
      });
      setHasClaimedSession(true);
      return;
    }

    // Second click (or if no pending tokens) is START
    triggerHaptic('heavy');
    setHasClaimedSession(false);
    setTimeLeftSeconds(6 * 3600);
    onStartAgent();
    confetti({
      particleCount: 35,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#34d399', '#10b981', '#38bdf8'],
    });
    toast.success(t.miningStartedToast || 'Agent activated for 6 hours! Mining started.', {
      icon: '🚀',
    });
  };

  const isMining = Boolean(isAgentActive && timeLeftSeconds > 0);

  return (
    <div className="flex-1 w-full flex flex-col justify-between overflow-hidden select-none">
      {/* 1. Hero Scene with Layered Sci-Fi Art, Phaser Core, and Overlaid StatPills */}
      <Scene
        power={power}
        tokens={tokens}
        liveTokens={liveTokens}
        isActive={isMining}
        onMineTap={(reward) => {
          // Optimistic local token increment on tap!
          setLiveTokens((prev) => prev + reward);
        }}
      />

      {/* 2. Bottom Control Panel matching Image 2 with consolidated console */}
      <ActionBar
        onSellTokens={() => setIsSellModalOpen(true)}
        onUpgradeAgent={onUpgradeAgent}
        isMining={isMining}
        timeLeftSeconds={timeLeftSeconds}
        formatCountdown={formatCountdown}
        onTimerClick={handleAgentButtonClick}
        liveTokens={liveTokens}
        power={power}
        hasClaimedSession={hasClaimedSession}
      />

      {/* Exact 1:1 Exchange Tokens to USD Modal from Target Bot */}
      {isSellModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 xs:p-4 animate-in fade-in select-none">
          <div className="w-full max-w-[320px] max-h-[90dvh] overflow-y-auto scrollbar-none bg-[#17171d] border border-[#2b2b36] rounded-2xl p-4 text-white shadow-2xl relative">
            {/* Title */}
            <h3 className="font-extrabold text-base text-white text-center mb-3 tracking-wide">
              {t.exchangeTitle || 'Exchange Tokens to USD'}
            </h3>

            <div className="space-y-3 text-xs mb-4">
              {/* Row 1: Exchange rate */}
              <div className="pb-2.5 border-b border-[#282834]">
                <span className="text-slate-400 font-medium text-xs block mb-1">
                  {t.exchangeRate || 'Exchange rate:'}
                </span>
                <span className="text-white font-extrabold text-sm tracking-wide">
                  100 Tokens = 0.01 USD
                </span>
              </div>

              {/* Row 2: Tokens earned */}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-slate-400 font-medium text-xs block mb-0.5">
                    {t.tokensEarned || 'Tokens earned:'}
                  </span>
                  <span className="text-[#a78bfa] font-cyber font-black text-sm tracking-wide">
                    {liveTokens.toFixed(5)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onSuccess}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 active:rotate-180 transition-all cursor-pointer"
                  title="Refresh Balance"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {/* Row 3: You will receive */}
              <div>
                <span className="text-slate-400 font-medium text-xs block mb-0.5">
                  {t.youWillReceive || 'You will receive:'}
                </span>
                <span className="text-[#34d399] font-cyber font-black text-sm tracking-wide">
                  {usdValueFromTokens.toFixed(5)}
                </span>
              </div>
            </div>

            {/* Buttons: CANCEL (Red 3D) & CONFIRM (Green 3D) */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsSellModalOpen(false)}
                className="w-full py-2.5 rounded-xl font-black text-white text-xs tracking-wider uppercase transition-all cursor-pointer active:translate-y-0.5"
                style={{
                  background: 'linear-gradient(180deg, #ef4444 0%, #dc2626 50%, #991b1b 100%)',
                  boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.4), inset 0 -1px 2px rgba(0,0,0,0.4), 0 3px 0 #7f1d1d, 0 6px 12px rgba(239,68,68,0.3)',
                  border: '1px solid #f87171',
                }}
              >
                {t.cancel || 'CANCEL'}
              </button>

              <button
                type="button"
                onClick={handleSellTokens}
                disabled={isSelling}
                className="w-full py-2.5 rounded-xl font-black text-white text-xs tracking-wider uppercase transition-all cursor-pointer active:translate-y-0.5 disabled:opacity-50"
                style={{
                  background: 'linear-gradient(180deg, #10b981 0%, #059669 50%, #047857 100%)',
                  boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.4), inset 0 -1px 2px rgba(0,0,0,0.4), 0 3px 0 #064e3b, 0 6px 12px rgba(16,185,129,0.3)',
                  border: '1px solid #34d399',
                }}
              >
                {isSelling ? '...' : (t.confirm || 'CONFIRM')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
