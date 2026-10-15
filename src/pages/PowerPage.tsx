import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { AGENT_NODES } from '../constants/gameData';
import { Zap, Flame, RefreshCw, Cpu, Layers, Server, Sparkles, Check } from 'lucide-react';

export const PowerPage: React.FC = () => {
  const {
    state,
    totalHashrateGh,
    buyNode,
    activateOverclock,
    activateAutoReboot,
    isOverclockActive,
  } = useGame();

  const [paymentCurrency, setPaymentCurrency] = useState<'TOKENS' | 'USDT'>('TOKENS');

  return (
    <div className="flex flex-col px-4 pb-24 pt-3 max-w-md mx-auto w-full">
      {/* Title & Total Hashrate Card */}
      <div className="glass-card rounded-3xl p-4 border border-cyan-500/20 bg-gradient-to-b from-slate-900 via-slate-900/90 to-[#070d1d] mb-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Total Farm Compute Power
            </span>
            <div className="text-3xl font-black text-white font-mono flex items-baseline gap-1 mt-0.5">
              <span>{totalHashrateGh.toLocaleString()}</span>
              <span className="text-sm text-cyan-400 font-bold">GH/s</span>
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Zap className="w-6 h-6 animate-pulse" />
          </div>
        </div>

        {/* Currency Switcher */}
        <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400 font-medium">Purchase Nodes with:</span>
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setPaymentCurrency('TOKENS')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                paymentCurrency === 'TOKENS'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              $NEURON
            </button>
            <button
              onClick={() => setPaymentCurrency('USDT')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                paymentCurrency === 'USDT'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              USDT
            </button>
          </div>
        </div>
      </div>

      {/* Boosters & Power-ups */}
      <div className="mb-4 space-y-2">
        <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase px-1">
          Instant Speed Multipliers
        </span>

        {/* Overclock Surge */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/40 to-slate-900 border border-amber-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-white">2X Overclock Surge</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                  6 Hours
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Doubles total hashrate output for 6 hours</p>
            </div>
          </div>

          <button
            onClick={activateOverclock}
            disabled={isOverclockActive}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              isOverclockActive
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 cursor-default'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20 active:scale-95'
            }`}
          >
            {isOverclockActive ? 'ACTIVE' : '2.00 USDT'}
          </button>
        </div>

        {/* Auto Reboot Agent */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/40 to-slate-900 border border-cyan-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-300">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-white">Auto-Reboot Agent</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30">
                  7 Days
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Auto-restarts mining cycle 24/7 without logging in</p>
            </div>
          </div>

          <button
            onClick={activateAutoReboot}
            disabled={state.autoRebootActive}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              state.autoRebootActive
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 cursor-default'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20 active:scale-95'
            }`}
          >
            {state.autoRebootActive ? 'ENABLED' : '3.50 USDT'}
          </button>
        </div>
      </div>

      {/* Compute Nodes Store List */}
      <div className="space-y-3">
        <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase px-1">
          Deploy AI Worker Nodes
        </span>

        {AGENT_NODES.map((node) => {
          const ownedCount = state.ownedNodes[node.id] || 0;
          const cost = paymentCurrency === 'TOKENS' ? node.costTokens : node.costUsdt;
          const canAfford =
            paymentCurrency === 'TOKENS'
              ? state.tokenBalance >= node.costTokens
              : state.usdtBalance >= node.costUsdt;

          return (
            <div
              key={node.id}
              className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all flex flex-col gap-3 shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="p-3 rounded-2xl border"
                    style={{
                      backgroundColor: `${node.accentColor}15`,
                      borderColor: `${node.accentColor}35`,
                      color: node.accentColor,
                    }}
                  >
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white">{node.name}</h3>
                      <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300 font-mono">
                        Tier {node.tier}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{node.description}</p>
                  </div>
                </div>

                {ownedCount > 0 && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/30 text-cyan-300 font-bold font-mono">
                    x{ownedCount}
                  </span>
                )}
              </div>

              {/* Specs & Yield preview */}
              <div className="grid grid-cols-2 gap-2 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/60 font-mono text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">Hashrate Power</span>
                  <span className="font-bold text-cyan-400">+{node.hashrateGh} GH/s</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">Daily Yield</span>
                  <span className="font-bold text-emerald-400">
                    +{node.dailyYieldTokens.toLocaleString()}{' '}
                    <span className="text-[10px] text-slate-400">(${(node.dailyYieldTokens / 10000).toFixed(2)})</span>
                  </span>
                </div>
              </div>

              {/* Purchase Button */}
              <button
                onClick={() => buyNode(node.id, paymentCurrency)}
                className={`w-full py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                  canAfford
                    ? paymentCurrency === 'TOKENS'
                      ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20 active:scale-98'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20 active:scale-98'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/60'
                }`}
              >
                <span>Deploy Node for</span>
                <span className="font-mono">
                  {paymentCurrency === 'TOKENS'
                    ? `${cost.toLocaleString()} $NEURON`
                    : `${cost.toFixed(2)} USDT`}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
