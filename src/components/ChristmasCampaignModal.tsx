import React, { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Coins,
  CheckCircle2,
  Flame,
  ExternalLink,
  Clock,
  Crown,
  Gift,
} from 'lucide-react';
import { CHRISTMAS_CAMPAIGN_END_MS } from './ChristmasFloatingButton';
import { triggerHaptic } from '../utils/telegram';
import { TelegramService } from '../services/telegram';
import { playFeedback } from '../services/sound';
import { api } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';

interface ChristmasCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvest: (amountUsd: number) => void;
}

const XMAS_PLANS = [
  {
    amount: 50,
    emoji: '🎄',
    titleKey: 'xmasPlanStarter',
    fallbackTitle: 'Santa Starter',
    tagKey: 'xmasTagEntry',
    fallbackTag: 'ENTRY',
  },
  {
    amount: 100,
    emoji: '🦌',
    titleKey: 'xmasPlanReindeer',
    fallbackTitle: 'Reindeer Node',
    tagKey: 'xmasTagPopular',
    fallbackTag: '🔥 POPULAR',
  },
  {
    amount: 250,
    emoji: '🛷',
    titleKey: 'xmasPlanSleigh',
    fallbackTitle: 'Sleigh Cluster',
    tagKey: 'xmasTag2x7d',
    fallbackTag: '2X IN 2D',
  },
  {
    amount: 500,
    emoji: '🌟',
    titleKey: 'xmasPlanNorthPole',
    fallbackTitle: 'North Pole VIP',
    tagKey: 'xmasTagVip',
    fallbackTag: 'VIP TIER',
  },
  {
    amount: 1000,
    emoji: '👑',
    titleKey: 'xmasPlanWhale',
    fallbackTitle: 'Santa Whale Vault',
    tagKey: 'xmasTagMax',
    fallbackTag: '💎 MAX ROI',
  },
] as const;

const SUPPORTED_CURRENCIES = ['USDT (All Chains)', 'TON / GRAM', 'BNB', 'TRX', 'ETH / USDC', 'SOL'];

const SNOWFLAKES = [
  { left: '8%', delay: '0s', dur: '6s', size: '12px' },
  { left: '25%', delay: '1.2s', dur: '7s', size: '10px' },
  { left: '47%', delay: '0.5s', dur: '5.6s', size: '13px' },
  { left: '68%', delay: '1.9s', dur: '6.5s', size: '11px' },
  { left: '88%', delay: '0.8s', dur: '5.8s', size: '12px' },
];

export const ChristmasCampaignModal: React.FC<ChristmasCampaignModalProps> = ({
  isOpen,
  onClose,
  onInvest,
}) => {
  const { t } = useLanguage();
  const [selectedAmount, setSelectedAmount] = useState<number>(100);
  const [now, setNow] = useState(() => Date.now());
  const [isLaunching, setIsLaunching] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const t1 = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t1);
  }, [isOpen]);

  if (!isOpen) return null;

  const remainingMs = Math.max(0, CHRISTMAS_CAMPAIGN_END_MS - now);
  const days = Math.floor(remainingMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((remainingMs / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((remainingMs / (1000 * 60)) % 60);
  const secs = Math.floor((remainingMs / 1000) % 60);

  const selectedPlan = XMAS_PLANS.find((p) => p.amount === selectedAmount) || XMAS_PLANS[1];
  const profitUsd = Number((selectedAmount * 1.0).toFixed(2));
  const totalReturnUsd = Number((selectedAmount + profitUsd).toFixed(2));
  const dailyProfitUsd = (profitUsd / 2).toFixed(2);

  const handleInvestNow = async () => {
    try {
      setIsLaunching(true);
      playFeedback('success');
      triggerHaptic('heavy');
      await api.registerDepositIntent(undefined, 'USDT_BEP20', selectedAmount).catch(() => {});
      onClose();
      onInvest(selectedAmount);
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02080d]/90 backdrop-blur-xl px-3 py-3 overflow-y-auto">
      <style>{`
        @keyframes arcticSnow {
          0% { transform: translateY(-14px) rotate(0deg); opacity: 0; }
          20% { opacity: 0.75; }
          80% { opacity: 0.6; }
          100% { transform: translateY(180px) rotate(180deg); opacity: 0; }
        }
        @keyframes goldSweep {
          0% { transform: translateX(-130%); }
          100% { transform: translateX(230%); }
        }
        .animate-arctic-snow { animation: arcticSnow linear infinite; }
        .animate-gold-sweep { animation: goldSweep 2.4s ease-in-out infinite; }
      `}</style>

      {/* Main Arctic Champagne-Gold Card */}
      <div className="relative w-full max-w-[420px] my-auto rounded-[28px] bg-gradient-to-b from-[#07222e] via-[#061520] to-[#030a12] border border-amber-200/35 shadow-[0_0_70px_rgba(16,185,129,0.22),0_0_50px_rgba(251,191,36,0.18)] overflow-hidden max-h-[88dvh] flex flex-col">
        {/* Top Arctic Aurora Glow + Snowfall Header */}
        <div className="relative px-4 pt-4 pb-3.5 bg-gradient-to-br from-[#0b3338] via-[#0a2232] to-transparent border-b border-white/10 overflow-hidden shrink-0">
          <div className="absolute -top-12 -left-8 w-44 h-44 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />
          <div className="absolute -top-12 -right-8 w-44 h-44 rounded-full bg-amber-300/20 blur-3xl pointer-events-none" />

          {SNOWFLAKES.map((s, idx) => (
            <span
              key={idx}
              className="animate-arctic-snow absolute top-0 text-cyan-100/70 pointer-events-none select-none"
              style={{ left: s.left, animationDelay: s.delay, animationDuration: s.dur, fontSize: s.size }}
            >
              ❄️
            </span>
          ))}

          {/* Top Bar: Event Badge + Close */}
          <div className="flex items-center justify-between gap-2 relative z-10">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-300/15 border border-amber-200/40 text-amber-200 text-[9.5px] font-black uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span>{t.xmasBadge || '10-Day Christmas Event • 100% ROI (2X) in 2 Days'}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Christmas Campaign"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center border border-white/15 cursor-pointer active:scale-90 transition-transform shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Title + Santa Crest */}
          <div className="mt-3 flex items-center gap-3 relative z-10">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-emerald-400 p-[2px] shadow-[0_6px_24px_rgba(251,191,36,0.35)] shrink-0">
              <div className="w-full h-full rounded-[14px] bg-[#061822] flex items-center justify-center text-3xl">
                🎅
              </div>
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-white leading-tight">
                {t.xmasTitle || 'Santa Claus 100% ROI Vault'}
              </h2>
              <p className="text-[11px] text-emerald-200/90 font-medium mt-0.5">
                {t.xmasSubtitle || 'Invest $50 – $1,000 → Double to +100% ROI in 2 Days'}
              </p>
            </div>
          </div>

          {/* Sleek Inline Countdown Pill */}
          <div className="mt-3 flex items-center justify-between gap-2 bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl px-3 py-2 relative z-10">
            <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-300" /> Event Ends In
            </span>
            <div className="flex items-center gap-1.5 font-mono text-xs sm:text-sm font-black text-amber-200">
              <span className="bg-white/10 px-1.5 py-0.5 rounded-md">{String(days).padStart(2, '0')}{t.xmasDays?.[0] || 'D'}</span>
              <span>:</span>
              <span className="bg-white/10 px-1.5 py-0.5 rounded-md">{String(hours).padStart(2, '0')}{t.xmasHrs?.[0] || 'H'}</span>
              <span>:</span>
              <span className="bg-white/10 px-1.5 py-0.5 rounded-md">{String(mins).padStart(2, '0')}{t.xmasMin?.[0] || 'M'}</span>
              <span>:</span>
              <span className="bg-emerald-400/20 text-emerald-300 px-1.5 py-0.5 rounded-md">{String(secs).padStart(2, '0')}{t.xmasSec?.[0] || 'S'}</span>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-3.5 sm:p-4 space-y-3 overflow-y-auto overscroll-contain flex-1">
          {/* 5-Chip Horizontal Amount Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5 px-0.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">
                Select Vault Tier
              </span>
              <span className="text-[10px] font-bold text-amber-300">
                $50 – $1,000
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {XMAS_PLANS.map((plan) => {
                const isSelected = selectedAmount === plan.amount;
                return (
                  <button
                    key={plan.amount}
                    type="button"
                    onClick={() => {
                      playFeedback('select');
                      triggerHaptic('selection');
                      setSelectedAmount(plan.amount);
                    }}
                    className={`relative rounded-2xl py-2 px-1 text-center transition-all cursor-pointer border active:scale-95 ${
                      isSelected
                        ? 'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 text-slate-950 border-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.45)] font-black'
                        : 'bg-white/[0.06] hover:bg-white/[0.11] text-white border-white/15 font-bold'
                    }`}
                  >
                    <div className="text-sm leading-none mb-1">{plan.emoji}</div>
                    <div className="text-[11px] sm:text-xs leading-none">${plan.amount}</div>
                    {plan.amount === 100 && (
                      <span className={`block text-[7.5px] mt-0.5 font-black uppercase ${isSelected ? 'text-slate-900' : 'text-amber-300'}`}>
                        HOT
                      </span>
                    )}
                    {plan.amount === 1000 && (
                      <span className={`block text-[7.5px] mt-0.5 font-black uppercase ${isSelected ? 'text-slate-900' : 'text-emerald-300'}`}>
                        MAX
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Big Hero Payout Ticket for Selected Tier */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white/[0.1] via-emerald-950/40 to-black/50 border border-amber-200/35 p-3.5 shadow-xl">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xl">{selectedPlan.emoji}</span>
                <div className="min-w-0">
                  <div className="text-white font-black text-sm truncate flex items-center gap-1">
                    {(t as any)[selectedPlan.titleKey] || selectedPlan.fallbackTitle}
                    {selectedAmount === 1000 && <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                  </div>
                  <div className="text-[10px] text-emerald-300 font-bold">
                    {t.xmasFullPayout7d || 'Full Payout in 2 Days'} • +${dailyProfitUsd}/day
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-[9px] font-black shrink-0">
                {(t as any)[selectedPlan.tagKey] || selectedPlan.fallbackTag}
              </span>
            </div>

            {/* Big 2X Conversion Display */}
            <div className="grid grid-cols-3 gap-2 items-center bg-black/45 rounded-2xl p-2.5 border border-white/10 text-center">
              <div>
                <div className="text-[8.5px] text-slate-400 font-bold uppercase">{t.xmasDeposit || 'Deposit'}</div>
                <div className="text-white font-black text-base sm:text-lg">${selectedAmount}</div>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-[9px] font-black text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-400/35">
                  +100% ROI
                </span>
                <div className="text-[10px] text-emerald-400 font-extrabold mt-1">+${profitUsd}</div>
              </div>
              <div>
                <div className="text-[8.5px] text-amber-200 font-bold uppercase">{t.xmasReturn7d || '2-Day Return'}</div>
                <div className="text-amber-300 font-black text-base sm:text-lg">${totalReturnUsd.toLocaleString()}</div>
              </div>
            </div>

            {/* 2-Day Milestone Track */}
            <div className="mt-2.5 flex items-center justify-between text-[9px] text-slate-300 font-bold px-1">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-300" /> Start: ${selectedAmount}</span>
              <span className="flex-1 h-[1px] bg-white/15 mx-2" />
              <span>Day 1: +50%</span>
              <span className="flex-1 h-[1px] bg-white/15 mx-2" />
              <span className="text-emerald-300 flex items-center gap-1">Day 2: ${totalReturnUsd.toLocaleString()} <span className="w-2 h-2 rounded-full bg-emerald-400" /></span>
            </div>
          </div>

          {/* FCFS + Live Payouts Row */}
          <div className="space-y-2">
            <div className="bg-amber-400/10 border border-amber-300/35 rounded-xl px-3 py-1.5 flex items-center justify-center gap-1.5 text-center">
              <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0 animate-pulse" />
              <span className="text-[10px] font-black text-amber-200 tracking-wide uppercase">
                {t.xmasFcfs || 'Hurry • FCFS For 1st 30,000 Users Only'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => TelegramService.openTelegramLink('https://t.me/TeslaMiningPayouts')}
              className="w-full text-left bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-400/35 rounded-2xl px-3 py-2 flex items-center justify-between gap-2 transition-all cursor-pointer active:scale-[0.99]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                  <span className="text-[10px] font-black text-emerald-300 uppercase tracking-wide truncate">
                    {t.xmasLivePayouts || 'Live Payouts • @TeslaMiningPayouts'}
                  </span>
                </div>
                <div className="text-[10px] text-emerald-100/80 truncate mt-0.5">
                  {t.xmasLivePayoutsSub || 'Verify real on-chain USDT, TON & BNB receipts anytime'}
                </div>
              </div>
              <span className="shrink-0 px-2 py-1 rounded-xl bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-[9px] font-black flex items-center gap-1">
                {t.xmasView || 'VIEW'} <ExternalLink className="w-2.5 h-2.5" />
              </span>
            </button>
          </div>

          {/* Accepted Currencies */}
          <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-2.5">
            <div className="text-[9.5px] font-bold text-slate-300 flex items-center gap-1.5 mb-1.5">
              <Coins className="w-3.5 h-3.5 text-amber-300" /> {t.xmasAllCurrencies || 'All Currencies Auto-Verified On-Chain:'}
            </div>
            <div className="flex flex-wrap gap-1">
              {SUPPORTED_CURRENCIES.map((cur) => (
                <span
                  key={cur}
                  className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-200 border border-white/10 flex items-center gap-1"
                >
                  <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" /> {cur}
                </span>
              ))}
            </div>
          </div>

          {/* Gold-to-Emerald Shimmer CTA */}
          <div className="pt-0.5 pb-1">
            <button
              type="button"
              onClick={handleInvestNow}
              disabled={isLaunching}
              className="relative overflow-hidden w-full py-3.5 rounded-2xl font-black text-slate-950 text-xs sm:text-sm tracking-wide uppercase transition-all cursor-pointer active:translate-y-0.5 flex items-center justify-center gap-2 border border-amber-100 shadow-[0_8px_28px_rgba(251,191,36,0.4)]"
              style={{
                background: 'linear-gradient(135deg, #fde68a 0%, #f59e0b 45%, #34d399 100%)',
              }}
            >
              <span className="animate-gold-sweep absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent skew-x-[-20deg] pointer-events-none" />
              <Gift className="w-4 h-4 relative z-10 shrink-0" />
              <span className="relative z-10">
                {t.xmasInvestBtn || 'INVEST'} ${selectedAmount} ➔ ${totalReturnUsd.toLocaleString()}
              </span>
              <ArrowRight className="w-4 h-4 relative z-10 shrink-0" />
            </button>
            <p className="text-[9.5px] text-slate-400 text-center mt-2 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              {t.xmasInstantVerify || 'Instant On-Chain Verification • Proofs in @TeslaMiningPayouts'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
