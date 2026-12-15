import React, { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Coins,
  CheckCircle2,
  Flame,
  Gift,
  ExternalLink,
  Clock,
  TrendingUp,
  Crown,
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
    accent: 'emerald',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
    activeRing: 'border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.35)] bg-gradient-to-r from-emerald-950/90 via-[#081c16] to-[#07111a]',
    idleBg: 'border-white/10 bg-[#0b111d]/85 hover:border-emerald-500/40',
  },
  {
    amount: 100,
    emoji: '🦌',
    titleKey: 'xmasPlanReindeer',
    fallbackTitle: 'Reindeer Node',
    tagKey: 'xmasTagPopular',
    fallbackTag: '🔥 POPULAR',
    accent: 'amber',
    badgeClass: 'bg-gradient-to-r from-amber-500/30 to-red-500/30 text-amber-200 border-amber-300/60',
    activeRing: 'border-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.38)] bg-gradient-to-r from-red-950/90 via-[#280a14] to-[#0b101d]',
    idleBg: 'border-amber-500/25 bg-[#120b14]/85 hover:border-amber-400/50',
  },
  {
    amount: 250,
    emoji: '🛷',
    titleKey: 'xmasPlanSleigh',
    fallbackTitle: 'Sleigh Cluster',
    tagKey: 'xmasTag2x7d',
    fallbackTag: '2X IN 7D',
    accent: 'cyan',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50',
    activeRing: 'border-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.32)] bg-gradient-to-r from-rose-950/85 via-[#180d22] to-[#091322]',
    idleBg: 'border-white/10 bg-[#0d101f]/85 hover:border-cyan-400/40',
  },
  {
    amount: 500,
    emoji: '🌟',
    titleKey: 'xmasPlanNorthPole',
    fallbackTitle: 'North Pole VIP',
    tagKey: 'xmasTagVip',
    fallbackTag: 'VIP TIER',
    accent: 'purple',
    badgeClass: 'bg-purple-500/25 text-purple-200 border-purple-400/55',
    activeRing: 'border-purple-400 shadow-[0_0_26px_rgba(192,132,252,0.35)] bg-gradient-to-r from-red-950/85 via-[#1d0a29] to-[#081a18]',
    idleBg: 'border-white/10 bg-[#100b1d]/85 hover:border-purple-400/45',
  },
  {
    amount: 1000,
    emoji: '👑',
    titleKey: 'xmasPlanWhale',
    fallbackTitle: 'Santa Whale Vault',
    tagKey: 'xmasTagMax',
    fallbackTag: '💎 MAX ROI',
    accent: 'gold',
    badgeClass: 'bg-gradient-to-r from-amber-400/30 to-yellow-300/25 text-amber-100 border-amber-300/70',
    activeRing: 'border-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.45)] bg-gradient-to-r from-amber-950/85 via-red-950/85 to-[#0b101d]',
    idleBg: 'border-amber-400/20 bg-[#130d12]/90 hover:border-amber-300/55',
  },
] as const;

const SUPPORTED_CURRENCIES = ['USDT (All Chains)', 'TON / GRAM', 'BNB', 'TRX', 'ETH / Base USDC', 'SOL'];

const SNOWFLAKES = [
  { left: '6%', delay: '0s', dur: '5.5s', size: '11px' },
  { left: '19%', delay: '1.1s', dur: '6.6s', size: '13px' },
  { left: '34%', delay: '0.4s', dur: '5.0s', size: '10px' },
  { left: '52%', delay: '1.9s', dur: '6.2s', size: '12px' },
  { left: '69%', delay: '0.7s', dur: '5.7s', size: '13px' },
  { left: '83%', delay: '2.3s', dur: '6.4s', size: '11px' },
  { left: '93%', delay: '1.4s', dur: '5.3s', size: '10px' },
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
  const dailyProfitUsd = (profitUsd / 7).toFixed(2);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020308]/92 backdrop-blur-xl px-2.5 sm:px-4 py-3 overflow-y-auto">
      <style>{`
        @keyframes xmasSnowFall {
          0% { transform: translateY(-16px) rotate(0deg); opacity: 0; }
          15% { opacity: 0.85; }
          85% { opacity: 0.7; }
          100% { transform: translateY(230px) rotate(180deg); opacity: 0; }
        }
        @keyframes santaBob {
          0%, 100% { transform: translateY(0px) rotate(-2deg) scale(1); }
          50% { transform: translateY(-6px) rotate(2deg) scale(1.05); }
        }
        @keyframes haloSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes ctaShimmer {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(220%); }
        }
        .animate-xmas-snow { animation: xmasSnowFall linear infinite; }
        .animate-santa-bob { animation: santaBob 2.6s ease-in-out infinite; }
        .animate-halo-spin { animation: haloSpin 6s linear infinite; }
        .animate-cta-shimmer { animation: ctaShimmer 2.4s ease-in-out infinite; }
      `}</style>

      <div className="relative w-full max-w-[430px] my-auto pt-11">
        {/* Floating 3D Santa Medallion Above Vault */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none">
          <div className="relative animate-santa-bob">
            <div className="absolute -inset-2 rounded-full bg-gradient-to-tr from-red-500/50 via-amber-400/50 to-emerald-400/40 blur-xl" />
            <div
              className="animate-halo-spin absolute -inset-[3px] rounded-full opacity-90"
              style={{
                background: 'conic-gradient(from 0deg, #fbbf24, #ef4444, #10b981, #fbbf24)',
              }}
            />
            <div className="relative w-[74px] h-[74px] sm:w-20 sm:h-20 rounded-full bg-gradient-to-b from-[#dc2626] via-[#991b1b] to-[#450a0a] border-2 border-[#090d16] shadow-[0_10px_30px_rgba(220,38,38,0.8)] flex items-center justify-center">
              <span className="text-4xl sm:text-5xl leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]">🎅</span>
              <span className="absolute -right-2 -top-1 text-lg sm:text-xl drop-shadow">🪙</span>
              <span className="absolute -left-2 bottom-0 text-base sm:text-lg drop-shadow">🎄</span>
            </div>
          </div>
        </div>

        {/* Main Luxury Festive Vault Container */}
        <div className="relative w-full rounded-[28px] bg-[#070b14] border border-amber-400/35 shadow-[0_0_70px_rgba(220,38,38,0.35),0_0_40px_rgba(16,185,129,0.18)] overflow-hidden max-h-[85dvh] flex flex-col">
          {/* Top Festive Ribbon */}
          <div
            className="h-1.5 w-full shrink-0"
            style={{
              background:
                'repeating-linear-gradient(45deg, #ef4444, #ef4444 10px, #fef3c7 10px, #fef3c7 20px, #10b981 20px, #10b981 30px)',
            }}
          />

          {/* Aurora Hero Section + Countdown */}
          <div className="relative px-3.5 sm:px-4 pt-11 pb-3.5 bg-gradient-to-b from-[#3b0712] via-[#170918] to-[#080d18] border-b border-amber-400/20 overflow-hidden shrink-0">
            <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-red-600/25 blur-3xl pointer-events-none" />
            <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />

            {SNOWFLAKES.map((s, idx) => (
              <span
                key={idx}
                className="animate-xmas-snow absolute top-0 text-white/80 pointer-events-none select-none"
                style={{ left: s.left, animationDelay: s.delay, animationDuration: s.dur, fontSize: s.size }}
              >
                ❄️
              </span>
            ))}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Christmas Campaign"
              className="absolute right-3 top-3 z-20 w-8 h-8 rounded-full bg-black/55 hover:bg-black/85 text-slate-300 hover:text-white flex items-center justify-center border border-white/15 cursor-pointer active:scale-90 transition-transform"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center relative z-10">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-500/25 via-red-500/25 to-emerald-500/25 border border-amber-300/55 text-amber-200 text-[9.5px] font-black uppercase tracking-wider mb-1.5 shadow-sm">
                <Sparkles className="w-3 h-3 text-amber-300" />
                {t.xmasBadge || '7-Day Christmas Event • 100% ROI (2X)'}
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight bg-gradient-to-r from-white via-amber-200 to-emerald-200 bg-clip-text text-transparent drop-shadow">
                {t.xmasTitle || 'Santa Claus 100% ROI Vault'}
              </h2>
              <p className="text-[11px] text-slate-300/95 mt-0.5 font-medium">
                {t.xmasSubtitle || 'Invest $50 – $1,000 → Double to +100% ROI in 7 Days'}
              </p>
            </div>

            {/* 4-Box Glassmorphic Countdown */}
            <div className="mt-3 grid grid-cols-4 gap-1.5 sm:gap-2 relative z-10">
              {[
                { label: t.xmasDays || 'DAYS', val: days },
                { label: t.xmasHrs || 'HRS', val: hours },
                { label: t.xmasMin || 'MIN', val: mins },
                { label: t.xmasSec || 'SEC', val: secs },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="relative overflow-hidden bg-black/55 backdrop-blur-md border border-amber-400/30 rounded-2xl py-2 px-1 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                >
                  <div className="font-mono text-lg sm:text-xl font-black text-amber-300 leading-none drop-shadow-[0_0_8px_rgba(251,191,36,0.45)]">
                    {String(unit.val).padStart(2, '0')}
                  </div>
                  <div className="text-[8px] font-extrabold text-slate-400 tracking-widest mt-1">
                    {unit.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-3 sm:p-4 space-y-2.5 overflow-y-auto overscroll-contain flex-1">
            {/* Live Payouts Proof Card + FCFS Urgency */}
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => TelegramService.openTelegramLink('https://t.me/TeslaMiningPayouts')}
                className="w-full text-left bg-gradient-to-r from-emerald-950/90 via-teal-950/75 to-emerald-950/90 hover:brightness-110 border border-emerald-400/45 rounded-2xl px-3 py-2 flex items-center justify-between gap-2 transition-all cursor-pointer active:scale-[0.99] shadow-[0_0_20px_rgba(16,185,129,0.2)]"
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
                <span className="shrink-0 px-2.5 py-1 rounded-xl bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-[9px] font-black flex items-center gap-1">
                  {t.xmasView || 'VIEW'} <ExternalLink className="w-2.5 h-2.5" />
                </span>
              </button>

              <div className="bg-gradient-to-r from-red-950/75 via-amber-950/55 to-red-950/75 border border-amber-400/45 rounded-xl px-3 py-1.5 flex items-center justify-center gap-1.5 text-center shadow-inner">
                <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0 animate-pulse" />
                <span className="text-[10px] sm:text-[10.5px] font-black text-amber-200 tracking-wide uppercase">
                  {t.xmasFcfs || 'Hurry • FCFS For 1st 30,000 Users Only'}
                </span>
                <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0 animate-pulse" />
              </div>
            </div>

            {/* Interactive Selected Vault Preview Card */}
            <div className="rounded-2xl bg-gradient-to-br from-[#13192b] via-[#0b101e] to-[#081312] border border-amber-400/40 p-3 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-[10px] font-black text-amber-300 uppercase tracking-wider">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  <span>2.0X Vault Simulator</span>
                </div>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                  +${dailyProfitUsd}/day × 7D
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center bg-black/45 rounded-xl p-2 border border-white/10">
                <div>
                  <div className="text-[8.5px] text-slate-400 font-bold uppercase">{t.xmasDeposit || 'Deposit'}</div>
                  <div className="text-white font-black text-sm sm:text-base">${selectedAmount}</div>
                </div>
                <div className="border-x border-white/10">
                  <div className="text-[8.5px] text-emerald-400 font-bold uppercase">{t.xmasProfit7d || '100% Profit (7D)'}</div>
                  <div className="text-emerald-400 font-black text-sm sm:text-base">+${profitUsd}</div>
                </div>
                <div>
                  <div className="text-[8.5px] text-amber-300 font-bold uppercase">{t.xmasReturn7d || '7-Day Return'}</div>
                  <div className="text-amber-300 font-black text-sm sm:text-base">${totalReturnUsd.toLocaleString()}</div>
                </div>
              </div>

              <div className="mt-2 h-1.5 w-full rounded-full bg-black/60 overflow-hidden border border-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(20, (selectedAmount / 1000) * 100))}%` }}
                />
              </div>
            </div>

            {/* 5 Luxury Vault Packages */}
            <div className="space-y-1.5">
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
                    className={`w-full text-left rounded-2xl p-2.5 border transition-all cursor-pointer active:scale-[0.99] ${
                      isSelected ? plan.activeRing : plan.idleBg
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 border ${
                          isSelected
                            ? 'bg-amber-400/20 border-amber-300/60 shadow-inner'
                            : 'bg-white/5 border-white/10'
                        }`}>
                          {plan.emoji}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-white font-extrabold text-xs truncate">
                              {(t as any)[plan.titleKey] || plan.fallbackTitle}
                            </span>
                            <span className={`text-[8.5px] font-black px-1.5 py-0.5 rounded-full border ${plan.badgeClass}`}>
                              {(t as any)[plan.tagKey] || plan.fallbackTag}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-slate-300 mt-0.5">
                            {t.xmasInvestLabel || 'Invest'} <span className="text-white font-bold">${plan.amount}</span> →{' '}
                            <span className="text-emerald-400 font-extrabold">+${profit.toFixed(0)}</span>{' '}
                            <span className="text-slate-400 text-[9.5px]">(~${dailyProfit}/d)</span>
                          </div>
                          <div className="text-[9px] text-amber-200/85 font-semibold flex items-center gap-1 mt-0.5">
                            <Clock className="w-2.5 h-2.5 text-amber-300" /> {t.xmasFullPayout7d || 'Full Payout in 7 Days'}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 pl-1">
                        <div className="flex items-center justify-end gap-1">
                          {plan.amount === 1000 && <Crown className="w-3.5 h-3.5 text-amber-300" />}
                          <span className="text-amber-300 font-black text-base leading-none">
                            ${ret.toLocaleString()}
                          </span>
                        </div>
                        <div className="text-[9px] font-extrabold text-emerald-400 mt-0.5">+100% / 7D</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Supported On-Chain Currencies */}
            <div className="bg-black/40 border border-white/10 rounded-2xl p-2.5">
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
                className="relative overflow-hidden w-full py-3.5 rounded-2xl font-black text-white text-xs sm:text-sm tracking-wide uppercase transition-all cursor-pointer active:translate-y-0.5 flex items-center justify-center gap-2 border border-amber-300/70 shadow-[0_8px_28px_rgba(220,38,38,0.55),0_0_20px_rgba(16,185,129,0.3)]"
                style={{
                  background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 40%, #059669 100%)',
                }}
              >
                <span className="animate-cta-shimmer absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent skew-x-[-20deg] pointer-events-none" />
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
