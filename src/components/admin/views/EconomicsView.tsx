import React, { useState } from 'react';
import {
  Sliders,
  DollarSign,
  Zap,
  TrendingUp,
  Percent,
  Clock,
  Coins,
  Wallet,
  Save,
  RotateCcw,
  Calculator,
  ShieldCheck,
} from 'lucide-react';
import { MathSettings } from '../AdminTypes';
import toast from 'react-hot-toast';

interface EconomicsViewProps {
  settings: MathSettings | null;
  onSaveSettings: (settings: any) => void;
  isSaving: boolean;
}

export const EconomicsView: React.FC<EconomicsViewProps> = ({
  settings,
  onSaveSettings,
  isSaving,
}) => {
  const [formData, setFormData] = useState<MathSettings>(() => {
    return (
      settings || {
        dailyProfitPercent: 1.43,
        powerPerUsd: 10000,
        tokensPerUsd: 10000,
        usdPerToken: 0.0001,
        sessionHours: 6,
        reinvestBonusPercent: 5,
        minDepositUsd: 1,
        minPayoutUsd: 0.1,
        minReinvestUsd: 1,
        starterPower: 100,
        referralJoinPower: 200,
        referralFirstDepositPower: 2500,
        masterWallets: {
          TON: 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6',
          BSC: '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',
          TRON: 'TY5nbCJXr6odDsXa1gE5uJv2ikDHvtPU2z',
          SOLANA: 'Bpq8Z5oYmXMvu33aLGC8M9dBrj9AdX8qXZxXgtzYnXT2',
          BASE: '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',
        },
        depositNetworks: [],
      }
    );
  });

  // Simulator State
  const [simUsdDeposit, setSimUsdDeposit] = useState<number>(10);
  const simPower = simUsdDeposit * (formData.powerPerUsd || 10000);
  const simDailyTokens = (simPower * ((formData.dailyProfitPercent || 1.43) / 100)) / (formData.usdPerToken ? formData.usdPerToken * 10000 : 1);
  const simDailyUsd = simUsdDeposit * ((formData.dailyProfitPercent || 1.43) / 100);
  const simMonthlyUsd = simDailyUsd * 30;
  const simAnnualApr = (formData.dailyProfitPercent || 1.43) * 365;

  return (
    <div className="space-y-5 font-mono text-xs">
      {/* Top Header */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h3 className="font-bold text-white uppercase text-sm tracking-wide">
              NETWORK ECONOMICS & TOKENOMICS ENGINE
            </h3>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Global mining coefficients, staking yield curves, and receiving master vaults
          </p>
        </div>

        <button
          onClick={() => onSaveSettings(formData)}
          disabled={isSaving}
          className="px-4 py-2 rounded bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-2 cursor-pointer transition-colors active:scale-95 disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{isSaving ? 'UPDATING...' : 'SAVE CONFIGURATION'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form Parameters (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Section A: Yield & Pricing */}
          <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E2330]/80 pb-2.5">
              <span className="font-bold text-white uppercase tracking-wider text-xs">
                1. MINING YIELD & RATIOS
              </span>
              <span className="text-[10px] text-slate-500">Live Mathematical Constants</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">DAILY PROFIT YIELD (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    value={formData.dailyProfitPercent}
                    onChange={(e) => setFormData({ ...formData, dailyProfitPercent: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-bold"
                  />
                  <Percent className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">POWER PER $1 USD (GH/s)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={formData.powerPerUsd}
                    onChange={(e) => setFormData({ ...formData, powerPerUsd: parseInt(e.target.value) || 0 })}
                    className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-bold"
                  />
                  <Zap className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">REINVEST BONUS (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={formData.reinvestBonusPercent}
                    onChange={(e) => setFormData({ ...formData, reinvestBonusPercent: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-bold"
                  />
                  <Percent className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">SESSION DURATION (HOURS)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={formData.sessionHours}
                    onChange={(e) => setFormData({ ...formData, sessionHours: parseFloat(e.target.value) || 6 })}
                    className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-bold"
                  />
                  <Clock className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">STARTER POWER (GH/s)</label>
                <input
                  type="number"
                  value={formData.starterPower}
                  onChange={(e) => setFormData({ ...formData, starterPower: parseInt(e.target.value) || 100 })}
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-bold"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">USD PER TOKEN SWAP</label>
                <input
                  type="number"
                  step="0.00001"
                  value={formData.usdPerToken}
                  onChange={(e) => setFormData({ ...formData, usdPerToken: parseFloat(e.target.value) || 0.0001 })}
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-bold"
                />
              </div>
            </div>
          </div>

          {/* Section B: Thresholds */}
          <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E2330]/80 pb-2.5">
              <span className="font-bold text-white uppercase tracking-wider text-xs">
                2. FINANCIAL THRESHOLDS & INCENTIVES
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">MIN DEPOSIT ($ USD)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.minDepositUsd}
                  onChange={(e) => setFormData({ ...formData, minDepositUsd: parseFloat(e.target.value) || 1 })}
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">MIN PAYOUT ($ USD)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.minPayoutUsd}
                  onChange={(e) => setFormData({ ...formData, minPayoutUsd: parseFloat(e.target.value) || 0.1 })}
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">MIN REINVEST ($ USD)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.minReinvestUsd}
                  onChange={(e) => setFormData({ ...formData, minReinvestUsd: parseFloat(e.target.value) || 1 })}
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="text-slate-400 block mb-1">REFERRAL JOIN POWER BONUS</label>
                <input
                  type="number"
                  value={formData.referralJoinPower}
                  onChange={(e) => setFormData({ ...formData, referralJoinPower: parseInt(e.target.value) || 200 })}
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">FIRST DEPOSIT REFERRAL POWER BONUS</label>
                <input
                  type="number"
                  value={formData.referralFirstDepositPower}
                  onChange={(e) => setFormData({ ...formData, referralFirstDepositPower: parseInt(e.target.value) || 2500 })}
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white"
                />
              </div>
            </div>
          </div>

          {/* Section C: Master Receiving Wallets */}
          <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E2330]/80 pb-2.5">
              <span className="font-bold text-white uppercase tracking-wider text-xs">
                3. MASTER RECEIVING WALLET ADDRESSES
              </span>
              <span className="text-[10px] text-emerald-400">Receives all user deposits</span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-slate-400 block mb-1">TON PROTOCOL MASTER VAULT</label>
                <input
                  type="text"
                  value={formData.masterWallets?.TON || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      masterWallets: { ...formData.masterWallets, TON: e.target.value },
                    })
                  }
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-mono text-xs"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">BNB SMART CHAIN (BSC / BEP-20) MASTER VAULT</label>
                <input
                  type="text"
                  value={formData.masterWallets?.BSC || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      masterWallets: { ...formData.masterWallets, BSC: e.target.value },
                    })
                  }
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-mono text-xs"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">TRON PROTOCOL (TRC-20) MASTER VAULT</label>
                <input
                  type="text"
                  value={formData.masterWallets?.TRON || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      masterWallets: { ...formData.masterWallets, TRON: e.target.value },
                    })
                  }
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-mono text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Interactive Yield Simulator (4 cols) */}
        <div className="lg:col-span-4 bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 border-b border-[#1E2330]/80 pb-3">
              <Calculator className="w-4 h-4 text-emerald-400" />
              <span className="font-bold text-white uppercase tracking-wider text-xs">
                YIELD PROJECTION SIMULATOR
              </span>
            </div>

            <div className="my-4 space-y-3">
              <div>
                <label className="text-slate-400 block mb-1">TEST DEPOSIT CAPITAL</label>
                <div className="flex items-center gap-2">
                  {[1, 5, 10, 50, 100].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => setSimUsdDeposit(amt)}
                      className={`flex-1 py-1 rounded text-[11px] font-bold border ${
                        simUsdDeposit === amt
                          ? 'bg-red-600 text-white border-red-500'
                          : 'bg-[#141722] text-slate-400 border-[#1E2330]'
                      }`}
                    >
                      ${amt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded bg-[#121520] border border-[#1E2330] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Allocated Power:</span>
                  <span className="font-bold text-white">{simPower.toLocaleString()} GH/s</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Daily USD Return:</span>
                  <span className="font-bold text-emerald-400">+${simDailyUsd.toFixed(4)} USD</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Monthly Yield (30d):</span>
                  <span className="font-bold text-white">+${simMonthlyUsd.toFixed(2)} USD</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Nominal Annual APR:</span>
                  <span className="font-bold text-cyan-400">{simAnnualApr.toFixed(1)}% APR</span>
                </div>
              </div>

              <div className="p-3 rounded bg-[#0A0C13] border border-emerald-500/20 text-[11px] text-emerald-300 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-emerald-400 inline mr-1" />
                This simulator uses the active formula:
                <code className="block mt-1 bg-[#141722] p-1.5 rounded text-[10px] text-slate-300">
                  Power = Deposit * {formData.powerPerUsd} GH/s
                  <br />
                  USD/day = Deposit * {formData.dailyProfitPercent}%
                </code>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#1E2330] text-[10px] text-slate-500">
            Changes take effect across the entire cluster immediately upon saving.
          </div>
        </div>
      </div>
    </div>
  );
};
