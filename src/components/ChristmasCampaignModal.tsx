import React, { useEffect, useState } from 'react';
import { X, Sparkles, ShieldCheck, ArrowRight, Coins, CheckCircle2, Flame, Gift, ExternalLink, Clock } from 'lucide-react';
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
    titleKey: 'xmasPlanStarter',
    fallbackTitle: '🎄 Santa Starter',
    tagKey: 'xmasTagEntry',
    fallbackTag: 'ENTRY',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    cardClass: 'from-emerald-950/75 via-[#0c1d18] to-slate-950/95 border-emerald-500/40',
  },
  {
    amount: 100,
    titleKey: 'xmasPlanReindeer',
    fallbackTitle: '🦌 Reindeer Node',
    tagKey: 'xmasTagPopular',
    fallbackTag: '🔥 POPULAR',
    badgeClass: 'bg-amber-400/25 text-amber-200 border-amber-300/60',
    cardClass: 'from-red-950/85 via-[#240a12] to-slate-950/95 border-amber-400/60',
  },
  {
    amount: 250,
    titleKey: 'xmasPlanSleigh',
    fallbackTitle: '🛷 Sleigh Cluster',
    tagKey: 'xmasTag2x7d',
    fallbackTag: '2X IN 7D',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/45',
    cardClass: 'from-rose-950/75 via-[#1c0c19] to-slate-950/95 border-rose-400/45',
  },
  {
    amount: 500,
    titleKey: 'xmasPlanNorthPole',
    fallbackTitle: '🌟 North Pole VIP',
    tagKey: 'xmasTagVip',
    fallbackTag: 'VIP TIER',
    badgeClass: 'bg-purple-500/25 text-purple-200 border-purple-400/50',
    cardClass: 'from-red-950/80 via-[#1b0b24] to-emerald-950/75 border-purple-400/50',
  },
  {
    amount: 1000,
    titleKey: 'xmasPlanWhale',
    fallbackTitle: '👑 Santa Whale Vault',
    tagKey: 'xmasTagMax',
    fallbackTag: '💎 MAX ROI',
    badgeClass: 'bg-amber-300/25 text-amber-100 border-amber-300/70',
    cardClass: 'from-amber-950/80 via-red-950/80 to-slate-950/95 border-amber-300/70',
  },
] as const;

const SUPPORTED_CURRENCIES = ['USDT (All Chains)', 'TON / GRAM', 'BNB', 'TRX', 'ETH / Base USDC', 'SOL'];

const SNOWFLAKES = [
  { left: '8%', delay: '0s', dur: '5.5s', size: '11px' },
  { left: '24%', delay: '1.2s', dur: '6.8s', size: '13px' },
  { left: '44%', delay: '0.5s', dur: '5.2s', size: '10px' },
  { left: '64%', delay: '2.1s', dur: '6.4s', size: '12px' },
  { left: '84%', delay: '0.8s', dur: '5.8s', size: '13px' },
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

  const profitUsd = Number((selectedAmount * 1.0).toFixed(2));
  const totalReturnUsd = Number((selectedAmount + profitUsd).toFixed(2));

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md px-3 py-4 overflow-y-auto">
      <style>{`
        @keyframes xmasSnowFall {
          0% { transform: translateY(-16px) rotate(0deg); opacity: 0; }
          15% { opacity: 0.8; }
          85% { opacity: 0.65; }
          100% { transform: translateY(200px) rotate(180deg); opacity: 0; }
        }
        @keyframes santaBob {
          0%, 100% { transform: translateY(0px) rotate(-2deg) scale(1); }
          50% { transform: translateY(-5px) rotate(2deg) scale(1.04); }
        }
        @keyframes ctaShimmer {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(220%); }
        }
        .animate-xmas-snow { animation: xmasSnowFall linear infinite; }
        .animate-santa-bob { animation: santaBob 2.8s ease-in-out infinite; }
        .animate-cta-shimmer { animation: ctaShimmer 2.6s ease-in-out infinite; }
      `}</style>

      <div className="relative w-full max-w-[420px] my-auto pt-10">
        {/* Floating Santa Claus + Gold Coin Emblem Above Card */}
        <div className="absolute top-1 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none">
          <div className="relative animate-santa-bob">
            <div className="absolute inset-0 rounded-full bg-amber-400/40 blur-xl scale-125" />
            <div className="relative w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-full bg-gradient-to-b from-red-500 via-red-600 to-rose-900 border-2 border-amber-300 shadow-[0_8px_28px_rgba(239,68,68,0.85)] flex items-center justify-center">
              <span className="text-4xl sm:text-5xl leading-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]">🎅</span>
              <span className="absolute -right-2 -top-1 text-lg sm:text-xl drop-shadow">🪙</span>
              <span className="absolute -left-2 bottom-0 text-base sm:text-lg drop-shadow">🎄</span>
            </div>
          </div>
        </div>

        {/* Main Responsive Card */}
        <div className="relative w-full rounded-3xl bg-gradient-to-b from-[#23060d] via-[#0c121e] to-[#060912] border-2 border-red-500/45 shadow-[0_0_60px_rgba(220,38,38,0.4)] overflow-hidden max-h-[84dvh] flex flex-col">
          {/* Festive Candy-Cane Strip */}
          <div
            className="h-1.5 w-full shrink-0"
            style={{
              background:
                'repeating-linear-gradient(45deg, #ef4444, #ef4444 10px, #ffffff 10px, #ffffff 20px, #10b981 20px, #10b981 30px)',
            }}
          />

          {/* Hero Header + 4-Box Countdown */}
          <div className="relative px-3.5 sm:px-4 pt-11 pb-3 bg-gradient-to-b from-red-950/75 via-rose-950/40 to-transparent border-b border-red-500/25 overflow-hidden shrink-0">
            {SNOWFLAKES.map((s, idx) => (
              <span
                key={idx}
                className="animate-xmas-snow absolute top-0 text-white/75 pointer-events-none select-none"
                style={{ left: s.left, animationDelay: s.delay, animationDuration: s.dur, fontSize: s.size }}
              >
                ❄️
              </span>
            ))}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Christmas Campaign"
              className="absolute right-3 top-3 z-20 w-8 h-8 rounded-full bg-black/50 hover:bg-black/80 text-slate-300 hover:text-white flex items-center justify-center border border-white/15 cursor-pointer active:scale-90 transition-transform"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center relative z-10">
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500/25 to-red-500/25 border border-amber-300/50 text-amber-200 text-[9.5px] font-black uppercase tracking-wider mb-1">
                <Sparkles className="w-3 h-3 text-amber-300" />
                {t.xmasBadge || '7-Day Christmas Event • 100% ROI (2X)'}
              </div>
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight drop-shadow">
                {t.xmasTitle || 'Santa Claus 100% ROI Vault'}
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {t.xmasSubtitle || 'Invest $50 – $1,000 → Double to +100% ROI in 7 Days'}
              </p>
            </div>

            {/* 4-Box Countdown Timer */}
            <div className="mt-2.5 grid grid-cols-4 gap-1.5 sm:gap-2 relative z-10">
              {[
                { label: t.xmasDays || 'DAYS', val: days },
                { label: t.xmasHrs || 'HRS', val: hours },
                { label: t.xmasMin || 'MIN', val: mins },
                { label: t.xmasSec || 'SEC', val: secs },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="bg-black/55 border border-red-400/35 rounded-xl py-1.5 px-1 text-center shadow-inner"
                >
                  <div className="font-mono text-base sm:text-lg font-black text-amber-300 leading-none">
                    {String(unit.val).padStart(2, '0')}
                  </div>
                  <div className="text-[8px] font-extrabold text-slate-400 tracking-widest mt-1">
                    {unit.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scrollable Body (smooth on iOS & Android) */}
          <div className="p-3 sm:p-4 space-y-2.5 overflow-y-auto overscroll-contain flex-1">
            {/* Live Telegram Payout Proofs Banner */}
            <button
              type="button"
              onClick={() => TelegramService.openTelegramLink('https://t.me/TeslaMiningPayouts')}
              className="w-full text-left bg-gradient-to-r from-emerald-950/80 via-teal-950/65 to-emerald-950/80 hover:from-emerald-900/80 hover:to-teal-900/70 border border-emerald-400/45 rounded-2xl px-3 py-2 flex items-center justify-between gap-2 transition-all cursor-pointer active:scale-[0.99] shadow-[0_0_16px_rgba(16,185,129,0.18)]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                  <span className="text-[10px] font-black text-emerald-300 uppercase tracking-wide truncate">
                    {t.xmasLivePayouts || 'Live Payouts • @TeslaMiningPayouts'}
                  </span>
                </div>
                <div className="text-[10px] font-medium text-emerald-100/85 truncate mt-0.5">
                  {t.xmasLivePayoutsSub || 'Verify real on-chain USDT, TON & BNB receipts anytime'}
                </div>
              </div>
              <span className="shrink-0 px-2 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[9px] font-black flex items-center gap-1">
                {t.xmasView || 'VIEW'} <ExternalLink className="w-2.5 h-2.5" />
              </span>
            </button>

            {/* Clean FCFS First 30K Users Banner (No fake numbers) */}
            <div className="bg-gradient-to-r from-red-950/70 via-amber-950/50 to-red-950/70 border border-amber-400/45 rounded-xl px-3 py-1.5 flex items-center justify-center gap-1.5 text-center">
              <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0 animate-pulse" />
              <span className="text-[10px] sm:text-[10.5px] font-black text-amber-200 tracking-wide uppercase">
                {t.xmasFcfs || 'Hurry • FCFS For 1st 30,000 Users Only'}
              </span>
              <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0 animate-pulse" />
            </div>

            {/* 5 Structured Investment Packages */}
            <div className="space-y-1.5 sm:space-y-2">
              {XMAS_PLANS.map((plan) => {
                const isSelected = selectedAmount === plan.amount;
                const ret = plan.amount * 2;
                const profit = plan.amount * 1.0;
                const dailyProfit = (profit / 7).toFixed(2);
                return (
                  <button
                    key={plan.amount}
                    type="button"
                    onClick={() => {
                      playFeedback('select');
                      triggerHaptic('selection');
                      setSelectedAmount(plan.amount);
                    }}
                    className={`w-full text-left rounded-2xl p-2.5 border bg-gradient-to-r ${plan.cardClass} transition-all cursor-pointer active:scale-[0.99] ${
                      isSelected
                        ? 'ring-2 ring-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.28)]'
                        : 'opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-white font-extrabold text-xs">{(t as any)[plan.titleKey] || plan.fallbackTitle}</span>
                          <span className={`text-[8.5px] font-black px-1.5 py-0.5 rounded-full border ${plan.badgeClass}`}>
                            {(t as any)[plan.tagKey] || plan.fallbackTag}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-slate-300 mt-0.5">
                          {t.xmasInvestLabel || 'Invest'} <span className="text-white font-bold">${plan.amount}</span> →{' '}
                          <span className="text-emerald-400 font-extrabold">+${profit.toFixed(0)}</span> (~${dailyProfit}/d)
                        </div>
                        <div className="text-[9px] text-amber-200/80 font-semibold flex items-center gap-1 mt-0.5">
                          <Clock className="w-2.5 h-2.5 text-amber-300" /> {t.xmasFullPayout7d || 'Full Payout in 7 Days'}
                        </div>
                      </div>
                      <div className="text-right shrink-0 pl-1">
                        <div className="text-amber-300 font-black text-base leading-none">${ret.toLocaleString()}</div>
                        <div className="text-[9px] font-extrabold text-emerald-400 mt-0.5">+100% / 7D</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 3-Column ROI Breakdown */}
            <div className="grid grid-cols-3 gap-1.5 bg-black/50 border border-amber-400/30 rounded-2xl p-2.5 text-center">
              <div>
                <div className="text-[8.5px] text-slate-400 font-bold uppercase">{t.xmasDeposit || 'Deposit'}</div>
                <div className="text-white font-black text-sm">${selectedAmount}</div>
              </div>
              <div className="border-x border-white/10">
                <div className="text-[8.5px] text-emerald-400 font-bold uppercase">{t.xmasProfit7d || '100% Profit (7D)'}</div>
                <div className="text-emerald-400 font-black text-sm">+${profitUsd}</div>
              </div>
              <div>
                <div className="text-[8.5px] text-amber-300 font-bold uppercase">{t.xmasReturn7d || '7-Day Return'}</div>
                <div className="text-amber-300 font-black text-sm">${totalReturnUsd.toLocaleString()}</div>
              </div>
            </div>

            {/* All Currencies Accepted */}
            <div className="bg-black/35 border border-white/10 rounded-2xl p-2.5">
              <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5 mb-1.5">
                <Coins className="w-3.5 h-3.5 text-amber-300" /> {t.xmasAllCurrencies || 'All Currencies Auto-Verified On-Chain:'}
              </div>
              <div className="flex flex-wrap gap-1">
                {SUPPORTED_CURRENCIES.map((cur) => (
                  <span
                    key={cur}
                    className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white/5 text-slate-200 border border-white/10 flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" /> {cur}
                  </span>
                ))}
              </div>
            </div>

            {/* Shimmer CTA Button */}
            <div className="pt-0.5 pb-1">
              <button
                type="button"
                onClick={handleInvestNow}
                disabled={isLaunching}
                className="relative overflow-hidden w-full py-3.5 rounded-2xl font-black text-white text-xs sm:text-sm tracking-wide uppercase transition-all cursor-pointer active:translate-y-0.5 flex items-center justify-center gap-2 border border-amber-300/60 shadow-[0_6px_24px_rgba(220,38,38,0.5)]"
                style={{
                  background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 45%, #059669 100%)',
                }}
              >
                <span className="animate-cta-shimmer absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[-20deg] pointer-events-none" />
                <Gift className="w-4 h-4 text-amber-200 relative z-10 shrink-0" />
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
    </div>
  );
};
