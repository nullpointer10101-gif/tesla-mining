import React from 'react';
import { useGame } from '../context/GameContext';
import { FloatingNeuronCore } from '../components/FloatingNeuronCore';
import { Zap, ChevronRight, Store, HardHat } from 'lucide-react';
import { SWAP_RATE } from '../constants/gameData';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';

interface DiggoMinePageProps {
  onOpenMiners: () => void;
  onOpenMarket: () => void;
}

export const DiggoMinePage: React.FC<DiggoMinePageProps> = ({
  onOpenMiners,
  onOpenMarket,
}) => {
  const {
    state,
    totalHashrateGh,
    tokensPerHour,
    claimTokens,
  } = useGame();

  // Convert hashrate GH/s to TH/s for Diggo style (e.g. 1.55 TH/s)
  const hashrateTh = (totalHashrateGh / 100).toFixed(2);
  const dailyYield = (tokensPerHour * 24).toFixed(2);

  // Unclaimed rewards to display
  const unclaimedTokensFormatted = state.unclaimedTokens.toFixed(6);
  const unclaimedUsdFormatted = (state.unclaimedTokens / SWAP_RATE).toFixed(8);

  const handleClaim = () => {
    if (state.unclaimedTokens <= 0.01) {
      toast.error('Nothing to collect yet!');
      return;
    }
    claimTokens();
  };

  return (
    <div className="flex-1 w-full h-full flex flex-col justify-between px-4 pt-1 pb-1 max-w-md mx-auto select-none text-white z-10">
      {/* 1. App Title & Giant Balance Header */}
      <div className="text-center pt-1 drop-shadow-lg">
        {/* Logo */}
        <div className="flex items-center justify-center gap-1.5">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#ca8a04] drop-shadow-[0_4px_8px_rgba(0,0,0,0.9)] font-sans">
            NEURON
          </h1>
          <span className="w-5 h-5 rounded-full bg-cyan-400 border-2 border-white flex items-center justify-center shadow-lg text-[10px]">
            💎
          </span>
        </div>
        <p className="text-[10px] tracking-[0.25em] font-extrabold text-[#7dd3fc] uppercase drop-shadow-md">
          DIG • FARM • TOGETHER
        </p>

        {/* Giant Main Balance */}
        <div className="mt-1">
          <div className="text-5xl sm:text-6xl font-black tracking-tight text-white drop-shadow-[0_6px_14px_rgba(0,0,0,0.95)] font-sans">
            {state.tokenBalance.toFixed(2)}
          </div>
          <div className="text-base sm:text-lg font-black text-[#facc15] tracking-wide -mt-1 drop-shadow-md">
            NEURON
          </div>
          <div className="inline-block mt-0.5 px-3 py-0.5 rounded-full bg-[#10172e]/80 border border-[#2b3a66] text-[10px] font-mono font-bold text-slate-200 shadow-md backdrop-blur-md">
            ≈ ${(state.tokenBalance / SWAP_RATE).toFixed(4)}
          </div>
        </div>
      </div>

      {/* 2. Floating 3D Cyber-Neuron Rig (Seamlessly floats over trending wallpaper) */}
      <div className="my-auto py-1">
        <FloatingNeuronCore hashrateTh={hashrateTh} />
      </div>

      {/* 3. Bottom Controls (Grounded on frosted glass) */}
      <div className="space-y-2">
        {/* Mining Speed Telemetry Bar */}
        <div className="w-full bg-[#0d1428]/85 border border-[#263765] rounded-2xl px-3.5 py-2 flex items-center justify-between shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-[#facc15]/20 border border-[#facc15]/40 flex items-center justify-center">
              <Zap className="w-4 h-4 text-[#facc15] fill-[#facc15]" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold block leading-none">
                Mining speed
              </span>
              <span className="text-xs font-black text-white font-sans">
                <span className="text-[#facc15]">{hashrateTh}</span> TH/s
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs font-black text-[#facc15] font-sans block leading-none">
              {dailyYield}
            </span>
            <span className="text-[10px] text-slate-400 font-bold">NEURON / 24h</span>
          </div>
        </div>

        {/* Giant 3D Glossy Yellow CLAIM Button */}
        <button
          onClick={handleClaim}
          className="w-full rounded-[26px] bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#eab308] border-t-2 border-x border-[#fffbeb] border-b-4 border-[#b45309] shadow-[0_8px_25px_rgba(234,179,8,0.5)] active:translate-y-0.5 active:border-b-2 active:shadow-md transition-all p-3 text-slate-950 flex flex-col justify-between"
        >
          <div className="w-full flex items-center justify-between">
            {/* Giant CLAIM text */}
            <span className="text-2xl sm:text-3xl font-black tracking-tight font-sans drop-shadow-sm ml-2">
              CLAIM
            </span>

            {/* Farmed amounts */}
            <div className="text-right mr-1">
              <span className="text-xs font-black text-slate-900 block font-mono">
                +{unclaimedTokensFormatted} NEURON
              </span>
              <span className="text-[10px] font-mono text-slate-800 font-bold block">
                ≈ ${unclaimedUsdFormatted}
              </span>
            </div>
          </div>

          {/* Bottom Status text */}
          <span className="text-[10px] font-extrabold text-slate-800 tracking-wider text-center w-full block uppercase mt-0.5">
            {state.unclaimedTokens > 0.01 ? 'Ready to collect' : 'Digging in progress...'}
          </span>
        </button>

        {/* Dual Action Capsule Buttons (Miners & Market) */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Purple Miners Capsule */}
          <button
            onClick={onOpenMiners}
            className="py-3 px-3.5 rounded-2xl bg-gradient-to-b from-[#a855f7] via-[#9333ea] to-[#7e22ce] border-t border-x border-[#e9d5ff] border-b-4 border-[#581c87] shadow-[0_6px_20px_rgba(147,51,234,0.45)] active:translate-y-0.5 active:border-b-2 active:shadow-md transition-all flex items-center justify-between text-white"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#facc15] flex items-center justify-center text-slate-950 shadow-md">
                <HardHat className="w-4 h-4 fill-slate-950 stroke-slate-950" />
              </div>
              <span className="text-sm font-black tracking-wide font-sans">
                Miners
              </span>
            </div>
            <ChevronRight className="w-4 h-4 stroke-[3px]" />
          </button>

          {/* Cyan Market Capsule */}
          <button
            onClick={onOpenMarket}
            className="py-3 px-3.5 rounded-2xl bg-gradient-to-b from-[#38bdf8] via-[#0ea5e9] to-[#0284c7] border-t border-x border-[#e0f2fe] border-b-4 border-[#0369a1] shadow-[0_6px_20px_rgba(14,165,233,0.45)] active:translate-y-0.5 active:border-b-2 active:shadow-md transition-all flex items-center justify-between text-white"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#fde047] flex items-center justify-center text-slate-950 shadow-md">
                <Store className="w-4 h-4 text-slate-950" />
              </div>
              <span className="text-sm font-black tracking-wide font-sans">
                Market
              </span>
            </div>
            <ChevronRight className="w-4 h-4 stroke-[3px]" />
          </button>
        </div>
      </div>
    </div>
  );
};
