import React, { useState } from 'react';
import { Zap, CreditCard, Sparkles } from 'lucide-react';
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

export const UpgradePage: React.FC<UpgradePageProps> = ({
  usdBalance,
  power,
  onSuccess,
  onOpenDeposit,
}) => {
  const { t } = useLanguage();
  const [usdAmount, setUsdAmount] = useState<number>(3);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Exact Math:
  // 1 USD = 10,000 Power
  // 30,000 Power ($3.00 deposit) = 3,000 Tokens daily = $0.30 / day = 10.0% profit per day
  const receivedPower = Math.floor(usdAmount * 10000);
  const dailyTokens = Math.floor(receivedPower * (3000 / 30000));
  const dailyUsd = dailyTokens / 10000;
  const profitRate = '10.0%';

  const quickPicks = [1, 3, 5, 10, 25, 50, 100];

  const handlePickAmount = (amt: number) => {
    playFeedback('select');
    setUsdAmount(amt);
  };

  const handleBuyPower = async () => {
    if (usdAmount <= 0) {
      triggerHaptic('error');
      toast.error('Please enter a valid USD amount');
      return;
    }

    if (usdBalance < usdAmount) {
      triggerHaptic('warning');
      toast.error(
        `${t.insufficientBalance || 'Insufficient balance'} ($${usdBalance.toFixed(4)}). ${t.pleaseDeposit || 'Please deposit'} $${(usdAmount - usdBalance).toFixed(2)}.`
      );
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
    <div className="w-full max-w-sm sm:max-w-md mx-auto px-0.5 xs:px-1 py-1 flex flex-col items-center select-none">
      {/* 1. Header Title */}
      <h1 className="text-xl font-extrabold text-white text-center mb-3.5 tracking-wide drop-shadow-sm font-sans">
        {t.powerStore || 'Power Store'}
      </h1>

      {/* 2. Main Glass Card */}
      <div className="w-full max-w-sm sm:max-w-md bg-[#090e1d]/95 border border-[#16213c] rounded-3xl p-4 shadow-2xl relative overflow-hidden backdrop-blur-md">
        {/* Subtle Ambient Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-10 bg-cyan-500/10 blur-xl pointer-events-none" />

        {/* Input Section */}
        <div className="text-center mb-3.5">
          <label className="block text-slate-300 font-bold text-xs tracking-wide mb-2">
            {t.enterAmount || 'Choose the USD amount:'}
          </label>
          <div className="relative max-w-[220px] mx-auto">
            <input
              type="number"
              min="1"
              max="5000"
              value={usdAmount || ''}
              onChange={(e) => setUsdAmount(Math.max(0, Number(e.target.value)))}
              className="w-full bg-[#060914] border border-[#18233f] focus:border-cyan-400 text-white font-black text-2xl text-center py-2 px-3 rounded-2xl shadow-inner outline-none font-cyber tracking-wider transition-colors"
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
              USD
            </span>
          </div>

          {/* Quick Amount Selector Pills */}
          <div className="flex items-center justify-center gap-1.5 flex-wrap mt-3">
            {quickPicks.map((amt) => (
              <button
                key={amt}
                onClick={() => handlePickAmount(amt)}
                className={`text-xs px-2.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer min-w-[42px] active:scale-95 ${
                  usdAmount === amt
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-sm border border-cyan-400/40'
                    : 'bg-[#0f172a] text-slate-400 hover:text-white border border-[#1c2948]'
                }`}
              >
                ${amt}
              </button>
            ))}
          </div>
        </div>

        {/* Receive Stats Section */}
        <div className="text-center mt-3 pt-3 border-t border-[#141d34]">
          <p className="text-slate-300 font-extrabold text-xs mb-2.5 text-left">
            {t.youWillReceive || 'You will receive:'}
          </p>

          <div className="space-y-2 text-left text-xs px-1">
            {/* 1. Power Output */}
            <div className="flex items-center justify-between pb-2 border-b border-[#141d34]">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-purple-400" />
                <span className="text-purple-300 font-extrabold text-sm">
                  {receivedPower.toLocaleString()} {t.power || 'Power'}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium font-cyber">10,000 / $1</span>
            </div>

            {/* 2. Tokens Daily */}
            <div className="flex items-center justify-between pb-2 border-b border-[#141d34]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                <span className="text-cyan-200 font-bold">
                  {dailyTokens.toLocaleString()} {t.tokens || 'Tokens'} / d
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-cyber">≈ ${dailyUsd >= 0.01 ? dailyUsd.toFixed(2) : dailyUsd.toFixed(4)}/d</span>
            </div>

            {/* 3. Profit per day */}
            <div className="flex items-center justify-between pb-1">
              <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> {profitRate} {t.dailyYield || 'Profit per day'}
              </span>
              <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                100% Passive
              </span>
            </div>
          </div>

          <p className="text-slate-500 text-[10px] italic mt-2.5 text-center">
            *Purchased power stays on the account forever
          </p>
        </div>

        {/* Big 3D Tactile Buy Button */}
        <div className="mt-4">
          <button
            onClick={handleBuyPower}
            disabled={isSubmitting || usdAmount <= 0}
            className="w-full py-3.5 rounded-2xl font-black text-white text-sm tracking-wider uppercase transition-all duration-150 cursor-pointer border border-cyan-400/40 active:translate-y-0.5 disabled:opacity-50"
            style={{
              background: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 50%, #0369a1 100%)',
              boxShadow: '0 4px 14px rgba(14,165,233,0.4)',
            }}
          >
            <span className="drop-shadow-sm">
              {isSubmitting
                ? 'PROCESSING...'
                : `${t.buyPower || 'BUY POWER'} ($${usdAmount})`}
            </span>
          </button>
        </div>
      </div>

      {/* Deposit Top-up Card Banner */}
      <div className="w-full max-w-sm sm:max-w-md mt-3 bg-[#090e1d]/90 border border-[#16213c] rounded-2xl p-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-sm shrink-0">
            <CreditCard className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-white font-extrabold text-xs">
              {t.depositTitle || 'Need to add funds?'}
            </h4>
            <p className="text-slate-400 text-[10px]">Deposit BNB, TRX, TON, USDT</p>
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
