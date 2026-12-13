import React, { useState } from 'react';
import { Zap, CreditCard, Sparkles, TrendingUp, ShieldCheck, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic } from '../utils/telegram';
import { playFeedback } from '../services/sound';

interface UpgradePageProps {
  usdBalance: number;
  power: number;
  onSuccess: () => void;
  onOpenDeposit: () => void;
}

const INVEST_PLANS = [
  { amount: 5, nameKey: 'planStarterRig', fallbackName: 'Starter Rig', tagKey: 'tagTestPlan', fallbackTag: 'TEST PLAN', color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30', badge: 'bg-emerald-500/20 text-emerald-300' },
  { amount: 10, nameKey: 'planGrowthNode', fallbackName: 'Growth Node', tagKey: 'tagMostPopular', fallbackTag: 'MOST POPULAR', color: 'from-cyan-500/25 to-blue-600/15 border-cyan-400/50', badge: 'bg-cyan-500/25 text-cyan-200' },
  { amount: 25, nameKey: 'planProCluster', fallbackName: 'Pro Cluster', tagKey: 'tagFastRoi', fallbackTag: 'FAST ROI', color: 'from-blue-500/20 to-indigo-500/10 border-blue-400/30', badge: 'bg-blue-500/20 text-blue-300' },
  { amount: 50, nameKey: 'planTeslaVip', fallbackName: 'Tesla VIP Rig', tagKey: 'tagVip', fallbackTag: 'VIP', color: 'from-purple-500/20 to-fuchsia-500/10 border-purple-400/40', badge: 'bg-purple-500/25 text-purple-200' },
  { amount: 100, nameKey: 'planWhaleFarm', fallbackName: 'Whale Farm', tagKey: 'tagMaxYield', fallbackTag: 'MAX YIELD', color: 'from-amber-500/20 to-orange-500/10 border-amber-400/40', badge: 'bg-amber-500/25 text-amber-200' },
] as const;

export const UpgradePage: React.FC<UpgradePageProps> = ({
  usdBalance,
  power,
  onSuccess,
  onOpenDeposit,
}) => {
  const { t } = useLanguage();
  const [usdAmount, setUsdAmount] = useState<number>(10);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Exact Math: 1 USD = 10,000 Power, 10% daily yield
  const receivedPower = Math.floor(usdAmount * 10000);
  const dailyTokens = Math.floor(receivedPower * (3000 / 30000));
  const dailyUsd = dailyTokens / 10000;
  const monthlyUsd = dailyUsd * 30;
  const currentDailyUsd = (power * 0.1) / 10000;
  const canPayFromBalance = usdBalance >= usdAmount && usdAmount >= 5;

  const handlePickAmount = (amt: number) => {
    playFeedback('select');
    triggerHaptic('selection');
    setUsdAmount(amt);
  };

  const handlePrimaryAction = async () => {
    if (usdAmount < 5) {
      triggerHaptic('error');
      toast.error('Minimum investment plan is $5 USDT');
      return;
    }

    if (!canPayFromBalance) {
      playFeedback('select');
      triggerHaptic('medium');
      onOpenDeposit();
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await api.buyPower(undefined, usdAmount);
      playFeedback('success');
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
      toast.success(res.message || t.purchaseSuccess || `Purchased ${receivedPower.toLocaleString()} Power!`);
      onSuccess();
    } catch (e: any) {
      triggerHaptic('error');
      toast.error(e.response?.data?.error || 'Failed to purchase power');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-sm sm:max-w-md mx-auto px-0.5 xs:px-1 py-1 flex flex-col items-center select-none space-y-3">
      {/* 1. Header + Live Miner Yield Pill */}
      <div className="w-full text-center">
        <h1 className="text-xl font-extrabold text-white tracking-wide drop-shadow-sm font-sans">
          {t.investPlansTitle || t.powerStore || 'Mining Investment Plans'}
        </h1>
        <p className="text-[11px] text-slate-400 mt-0.5">
          {t.currentRateLabel || 'Your Current Rate:'} <span className="text-cyan-300 font-bold">{power.toLocaleString()} GH/s</span> ({'$'}{currentDailyUsd.toFixed(2)}/day)
        </p>
      </div>

      {/* 2. Investment Plans Selector Cards */}
      <div className="w-full grid grid-cols-1 gap-2">
        {INVEST_PLANS.map((plan) => {
          const isSelected = usdAmount === plan.amount;
          const planPower = plan.amount * 10000;
          const planDaily = plan.amount * 0.1;
          const planMonthly = planDaily * 30;
          return (
            <button
              key={plan.amount}
              onClick={() => handlePickAmount(plan.amount)}
              className={`w-full text-left rounded-2xl p-3 border transition-all cursor-pointer active:scale-[0.99] bg-gradient-to-r ${plan.color} ${
                isSelected
                  ? 'ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                  : 'opacity-85 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#090e1d]/90 border border-white/10 flex flex-col items-center justify-center shrink-0">
                    <span className="text-white font-black text-sm leading-none">${plan.amount}</span>
                    <span className="text-[8px] text-slate-400 font-bold">USDT</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-white font-extrabold text-xs">{(t as any)[plan.nameKey] || plan.fallbackName}</span>
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${plan.badge}`}>
                        {(t as any)[plan.tagKey] || plan.fallbackTag}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5 flex items-center gap-2">
                      <span className="text-purple-300 font-bold">{planPower.toLocaleString()} GH/s</span>
                      <span className="text-slate-500">•</span>
                      <span className="text-emerald-400 font-bold">10%/day</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-emerald-400 font-black text-sm">+${planDaily.toFixed(2)}<span className="text-[10px] font-semibold text-slate-400">/d</span></div>
                  <div className="text-[10px] text-slate-300 font-semibold">${planMonthly.toFixed(0)} / 30d</div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. Custom Amount & Live ROI Breakdown Card */}
      <div className="w-full bg-[#090e1d] border border-[#16213c] rounded-3xl p-4 shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-slate-300 font-bold text-xs">{t.customAmountUsd || 'Custom Amount (USD):'}</span>
          <div className="relative w-32">
            <input
              type="number"
              min="5"
              max="5000"
              value={usdAmount || ''}
              onChange={(e) => setUsdAmount(Math.max(0, Number(e.target.value)))}
              className="w-full bg-[#060914] border border-[#18233f] focus:border-cyan-400 text-white font-black text-lg text-center py-1.5 pr-10 pl-2 rounded-xl outline-none font-cyber"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-[10px]">
              USDT
            </span>
          </div>
        </div>

        <div className="space-y-2 text-xs pt-2.5 border-t border-[#141d34]">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-purple-400" /> {t.hashrateAdded || 'Hashrate Added'}
            </span>
            <span className="text-purple-300 font-extrabold">+{receivedPower.toLocaleString()} GH/s</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> {t.dailyReturn30d || 'Daily / 30-Day Return'}
            </span>
            <span className="text-emerald-400 font-extrabold">
              +${dailyUsd.toFixed(2)}/d (${monthlyUsd.toFixed(2)})
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> {t.contractDuration || 'Contract Duration'}
            </span>
            <span className="text-cyan-300 font-bold">{t.lifetimeBreakEven || 'Lifetime • Break-even 10d'}</span>
          </div>
        </div>

        {/* Big 3D Action Button */}
        <div className="mt-4">
          <button
            onClick={handlePrimaryAction}
            disabled={isSubmitting || usdAmount < 5}
            className="w-full py-3.5 rounded-2xl font-black text-white text-sm tracking-wider uppercase transition-all duration-150 cursor-pointer border border-cyan-400/40 active:translate-y-0.5 disabled:opacity-50 flex items-center justify-center gap-2"
            style={{
              background: canPayFromBalance
                ? 'linear-gradient(180deg, #10b981 0%, #059669 100%)'
                : 'linear-gradient(180deg, #38bdf8 0%, #0284c7 50%, #0369a1 100%)',
              boxShadow: '0 4px 14px rgba(14,165,233,0.4)',
            }}
          >
            <span>
              {isSubmitting
                ? '...'
                : canPayFromBalance
                ? `${t.activatePlanBalance || 'ACTIVATE FROM BALANCE'} ($${usdAmount})`
                : `${t.investNowBtn || 'INVEST'} $${usdAmount}`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
          {!canPayFromBalance && (
            <p className="text-[10px] text-slate-400 text-center mt-2 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              {t.autoVerifiesNote || 'Auto-verifies on TON, USDT (BEP20/TRC20), Base, ETH & Solana'}
            </p>
          )}
        </div>
      </div>

      {/* 4. Quick Deposit Banner */}
      <div className="w-full bg-[#090e1d]/90 border border-[#16213c] rounded-2xl p-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-sm shrink-0">
            <CreditCard className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-white font-extrabold text-xs">
              {t.directCryptoDeposit || t.depositTitle || 'Direct Crypto Deposit'}
            </h4>
            <p className="text-slate-400 text-[10px]">TON • USDT • BNB • Base • ETH • SOL</p>
          </div>
        </div>
        <button
          onClick={onOpenDeposit}
          className="px-3 py-1.5 bg-[#141d33] hover:bg-[#1a2642] text-cyan-300 font-bold text-xs rounded-xl border border-[#232f52] cursor-pointer active:scale-95 transition-all uppercase"
        >
          {t.deposit || 'Deposit'}
        </button>
      </div>
    </div>
  );
};
