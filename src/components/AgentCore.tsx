import React from 'react';
import { useGame } from '../context/GameContext';
import { Play, Sparkles, Zap, ArrowRightLeft, ShieldCheck, AlertCircle } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface AgentCoreProps {
  onOpenSwap: () => void;
}

export const AgentCore: React.FC<AgentCoreProps> = ({ onOpenSwap }) => {
  const { t } = useLanguage();
  const {
    state,
    totalHashrateGh,
    tokensPerHour,
    usdtPerHour,
    miningCycleRemainingSeconds,
    isCycleFinished,
    isOverclockActive,
    startMining,
    claimTokens,
  } = useGame();

  const isRunning = state.isMiningActive && !isCycleFinished;

  // Format cycle countdown
  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = Math.floor(totalSeconds % 60);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s
      .toString()
      .padStart(2, '0')}`;
  };

  // Progress through current 8h cycle
  const cycleProgress = state.isMiningActive
    ? Math.min(100, Math.floor(((state.miningCycleSeconds - miningCycleRemainingSeconds) / state.miningCycleSeconds) * 100))
    : 0;

  return (
    <div className="w-full flex flex-col items-center">
      {/* Power & Status HUD Header */}
      <div className="w-full flex items-center justify-between px-2 mb-3">
        {/* Hashrate Indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-slate-900/90 border border-cyan-500/30 shadow-lg shadow-cyan-950/40">
          <div className="p-1.5 rounded-xl bg-cyan-500/20 text-cyan-400">
            <Zap className={`w-4 h-4 ${isRunning ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">Active Hashrate</div>
            <div className="text-base font-black text-white font-mono flex items-center gap-1">
              <span>{totalHashrateGh.toLocaleString()}</span>
              <span className="text-xs text-cyan-400 font-bold">GH/s</span>
              {isOverclockActive && (
                <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold ml-1 border border-amber-500/30">
                  2X SURGE
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Live Status Badge */}
        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border text-xs font-bold tracking-wide ${
            isRunning
              ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40 shadow-sm shadow-emerald-500/20'
              : 'bg-amber-950/50 text-amber-300 border-amber-500/30'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isRunning ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'
            }`}
          />
          <span>{isRunning ? 'AGENT ONLINE' : 'AGENT STOPPED'}</span>
        </div>
      </div>

      {/* Central Visual AI Agent Rig */}
      <div className="relative my-4 flex items-center justify-center">
        {/* Ambient Glow Aura */}
        <div
          className={`absolute w-64 h-64 rounded-full blur-3xl opacity-40 transition-all duration-700 ${
            isRunning ? 'bg-cyan-500' : 'bg-amber-600/30'
          }`}
        />

        {/* Outer Rotating Cybernetic Ring */}
        <div
          className={`w-56 h-56 rounded-full border-2 border-dashed ${
            isRunning
              ? 'border-cyan-500/40 animate-spin-slow'
              : 'border-slate-700'
          } flex items-center justify-center p-3 relative`}
          style={{ animationDuration: '24s' }}
        >
          {/* Orbital Satellite Dots */}
          <div className="absolute -top-1 w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400" />
          <div className="absolute -bottom-1 w-2.5 h-2.5 rounded-full bg-purple-400 shadow-lg shadow-purple-400" />
          <div className="absolute -left-1 w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400" />
        </div>

        {/* Inner Core Cyber Shield */}
        <div className="absolute w-44 h-44 rounded-full bg-gradient-to-b from-slate-900/90 via-[#0b1329] to-slate-950 border border-cyan-500/30 shadow-2xl flex flex-col items-center justify-center text-center p-3 backdrop-blur-md">
          {/* AI Robot / Agent Icon Visual */}
          <div className="relative mb-1">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center border shadow-inner ${
                isRunning
                  ? 'bg-gradient-to-tr from-cyan-950 to-slate-900 border-cyan-400/50 text-cyan-300 shadow-cyan-500/20'
                  : 'bg-slate-900 border-slate-700 text-slate-500'
              }`}
            >
              <Zap className={`w-8 h-8 ${isRunning ? 'animate-pulse text-cyan-300' : 'text-slate-600'}`} />
            </div>
            {isRunning && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
              </span>
            )}
          </div>

          {/* Model Designation */}
          <span className="text-[11px] font-mono tracking-widest text-slate-400 uppercase font-semibold">
            {isRunning ? 'NEURAL V3 ACTIVE' : 'STANDBY MODE'}
          </span>

          {/* Cycle Remaining Countdown */}
          {isRunning ? (
            <div className="mt-1 text-xs font-mono font-bold text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded-full border border-cyan-500/20">
              {formatTime(miningCycleRemainingSeconds)}
            </div>
          ) : (
            <div className="mt-1 text-[11px] font-mono font-semibold text-amber-300 bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-500/20">
              Ready to start
            </div>
          )}
        </div>
      </div>

      {/* Cycle Progress Bar */}
      {isRunning && (
        <div className="w-full max-w-xs mb-4">
          <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1 px-1">
            <span>Cycle Runtime (8h)</span>
            <span className="text-cyan-400 font-bold">{cycleProgress}%</span>
          </div>
          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-500"
              style={{ width: `${cycleProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Real-Time Live Farmed Token Counter */}
      <div className="w-full glass-card rounded-3xl p-4 border border-cyan-500/20 bg-gradient-to-b from-slate-900/90 to-[#070b16] mb-4 text-center relative overflow-hidden shadow-xl">
        <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1 flex items-center justify-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Farmed Unclaimed Pool</span>
        </div>

        {/* Dynamic Live Ticking Balance */}
        <div className="text-4xl font-black font-mono tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-emerald-300">
          {state.unclaimedTokens.toFixed(2)}
          <span className="text-cyan-400 text-lg font-bold ml-1.5">$NEURON</span>
        </div>

        {/* USDT Value Equivalent */}
        <div className="text-xs font-mono text-slate-400 mt-0.5">
          ≈ ${(state.unclaimedTokens / 10000).toFixed(4)} USDT
        </div>

        {/* Hourly and Daily Estimates */}
        <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-800/80">
          <div className="bg-slate-950/60 rounded-xl p-2 border border-slate-800/50">
            <span className="text-[10px] text-slate-400 uppercase block">{t.yieldPerHourLabel || 'Yield / Hour'}</span>
            <span className="text-xs font-bold text-white font-mono">
              +{Math.floor(tokensPerHour).toLocaleString()}{' '}
              <span className="text-[10px] text-cyan-400">(${(usdtPerHour).toFixed(3)})</span>
            </span>
          </div>
          <div className="bg-slate-950/60 rounded-xl p-2 border border-slate-800/50">
            <span className="text-[10px] text-slate-400 uppercase block">{t.dailyEstimateLabel || 'Daily Estimate'}</span>
            <span className="text-xs font-bold text-emerald-400 font-mono">
              +{(Math.floor(tokensPerHour * 24)).toLocaleString()}{' '}
              <span className="text-[10px] text-emerald-300">(${(usdtPerHour * 24).toFixed(2)})</span>
            </span>
          </div>
        </div>
      </div>

      {/* Primary Action Buttons (Identical to AI Lab) */}
      <div className="w-full flex flex-col gap-2.5">
        {!isRunning ? (
          <button
            onClick={startMining}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-slate-950 font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-transform"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            <span>START AGENT (8H CYCLE)</span>
          </button>
        ) : (
          <button
            onClick={claimTokens}
            disabled={state.unclaimedTokens <= 0.1}
            className={`w-full py-4 rounded-2xl font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all ${
              state.unclaimedTokens > 0.1
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-cyan-500/25 active:scale-[0.98]'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
            }`}
          >
            <Sparkles className="w-5 h-5 text-cyan-300" />
            <span>CLAIM REWARDS ({Math.floor(state.unclaimedTokens).toLocaleString()} $NEURON)</span>
          </button>
        )}

        {/* Quick Shortcut to Sell Tokens / Swap */}
        <button
          onClick={onOpenSwap}
          className="w-full py-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
        >
          <ArrowRightLeft className="w-3.5 h-3.5 text-cyan-400" />
          <span>{t.sellMinedTokensUsdt || 'Sell Mined Tokens to USDT'}</span>
        </button>
      </div>
    </div>
  );
};
