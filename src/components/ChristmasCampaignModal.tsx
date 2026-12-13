import React, { useEffect, useState } from 'react';
import { X, Sparkles, ShieldCheck, ArrowRight, Clock, Coins, CheckCircle2 } from 'lucide-react';
import { CHRISTMAS_CAMPAIGN_END_MS } from './ChristmasFloatingButton';
import { triggerHaptic } from '../utils/telegram';
import { playFeedback } from '../services/sound';
import { api } from '../services/api';

interface ChristmasCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvest: (amountUsd: number) => void;
}

const XMAS_PLANS = [
  {
    amount: 50,
    title: '🎄 Santa Starter',
    tag: 'ENTRY',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    cardClass: 'from-emerald-950/70 to-slate-900/90 border-emerald-500/35',
  },
  {
    amount: 100,
    title: '🦌 Reindeer Node',
    tag: 'POPULAR',
    badgeClass: 'bg-amber-500/25 text-amber-200 border-amber-400/40',
    cardClass: 'from-red-950/75 to-slate-900/90 border-amber-400/50',
  },
  {
    amount: 250,
    title: '🛷 Sleigh Cluster',
    tag: 'FAST 50%',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/35',
    cardClass: 'from-rose-950/70 to-slate-900/90 border-rose-400/40',
  },
  {
    amount: 500,
    title: '🌟 North Pole VIP',
    tag: 'VIP',
    badgeClass: 'bg-purple-500/25 text-purple-200 border-purple-400/40',
    cardClass: 'from-red-950/80 to-emerald-950/70 border-purple-400/45',
  },
  {
    amount: 1000,
    title: '👑 Santa Whale Vault',
    tag: 'MAX YIELD',
    badgeClass: 'bg-amber-400/25 text-amber-200 border-amber-300/60',
    cardClass: 'from-amber-950/75 via-red-950/75 to-slate-900/95 border-amber-300/60',
  },
];

const SUPPORTED_CURRENCIES = ['USDT (BEP20/TRC20/ERC20)', 'TON / GRAM', 'BNB', 'TRX', 'ETH / Base USDC', 'SOL'];

export const ChristmasCampaignModal: React.FC<ChristmasCampaignModalProps> = ({
  isOpen,
  onClose,
  onInvest,
}) => {
  const [selectedAmount, setSelectedAmount] = useState<number>(100);
  const [now, setNow] = useState(() => Date.now());
  const [isLaunching, setIsLaunching] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const remainingMs = Math.max(0, CHRISTMAS_CAMPAIGN_END_MS - now);
  const days = Math.floor(remainingMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((remainingMs / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((remainingMs / (1000 * 60)) % 60);
  const secs = Math.floor((remainingMs / 1000) % 60);

  const profitUsd = Number((selectedAmount * 0.5).toFixed(2));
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 overflow-y-auto">
      <div className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-[#1f070d] via-[#0c141d] to-[#080b14] border border-red-500/40 shadow-[0_0_50px_rgba(220,38,38,0.35)] overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Festive Top Banner */}
        <div className="relative px-4 pt-4 pb-3 bg-gradient-to-r from-red-900/60 via-rose-900/40 to-emerald-900/50 border-b border-red-500/30">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Christmas Campaign"
            className="absolute right-3 top-3 w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-slate-300 hover:text-white flex items-center justify-center border border-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 pr-8">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500 to-rose-700 border border-amber-300/60 flex items-center justify-center text-3xl shadow-lg shrink-0">
              🎅
            </div>
            <div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[9px] font-black uppercase tracking-wider mb-1">
                <Sparkles className="w-2.5 h-2.5" /> 7-Day Christmas Event • 50% ROI
              </div>
              <h2 className="text-base font-black text-white leading-tight">
                Santa Claus 50% ROI Vault
              </h2>
            </div>
          </div>

          {/* 7-Day Live Countdown */}
          <div className="mt-3 flex items-center justify-between bg-black/40 rounded-xl px-3 py-2 border border-white/10">
            <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-red-400" /> Ends In:
            </span>
            <span className="font-mono text-xs font-black text-amber-300 tracking-wider">
              {days}d : {String(hours).padStart(2, '0')}h : {String(mins).padStart(2, '0')}m : {String(secs).padStart(2, '0')}s
            </span>
          </div>
        </div>

        {/* Scrollable Plans Body */}
        <div className="p-4 space-y-2.5 overflow-y-auto">
          <p className="text-[11px] text-slate-300 text-center">
            Select a Christmas plan (<span className="text-emerald-400 font-bold">$50 – $1,000 USDT</span>) for <span className="text-amber-300 font-bold">+50% ROI</span> in all currencies:
          </p>

          <div className="space-y-2">
            {XMAS_PLANS.map((plan) => {
              const isSelected = selectedAmount === plan.amount;
              const ret = plan.amount * 1.5;
              const profit = plan.amount * 0.5;
              return (
                <button
                  key={plan.amount}
                  type="button"
                  onClick={() => {
                    playFeedback('select');
                    triggerHaptic('selection');
                    setSelectedAmount(plan.amount);
                  }}
                  className={`w-full text-left rounded-2xl p-3 border bg-gradient-to-r ${plan.cardClass} transition-all cursor-pointer active:scale-[0.99] ${
                    isSelected ? 'ring-2 ring-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.25)]' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-white font-extrabold text-xs">{plan.title}</span>
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full border ${plan.badgeClass}`}>
                          {plan.tag}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5">
                        Invest <span className="text-white font-bold">${plan.amount}</span> → Earn{' '}
                        <span className="text-emerald-400 font-bold">+${profit.toFixed(0)} Profit</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-amber-300 font-black text-sm">${ret.toLocaleString()}</div>
                      <div className="text-[9px] font-bold text-emerald-400">+50% ROI</div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* All Currencies Accepted */}
          <div className="bg-black/35 border border-white/10 rounded-2xl p-2.5">
            <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5 mb-1.5">
              <Coins className="w-3.5 h-3.5 text-amber-300" /> All Currencies Supported (Auto-Verify):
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

          {/* Summary & CTA */}
          <div className="pt-1">
            <button
              type="button"
              onClick={handleInvestNow}
              disabled={isLaunching}
              className="w-full py-3.5 rounded-2xl font-black text-white text-sm tracking-wide uppercase transition-all cursor-pointer active:translate-y-0.5 flex items-center justify-center gap-2 border border-amber-300/50 shadow-[0_6px_20px_rgba(220,38,38,0.45)]"
              style={{
                background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 50%, #059669 100%)',
              }}
            >
              <span>
                🎅 INVEST ${selectedAmount} ➔ GET ${totalReturnUsd.toLocaleString()} (50% ROI)
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-[10px] text-slate-400 text-center mt-2 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              On-chain verified • Live proofs in @TeslaMiningPayouts
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
