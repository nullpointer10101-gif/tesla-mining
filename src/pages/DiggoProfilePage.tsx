import React from 'react';
import { useGame } from '../context/GameContext';
import { User, ShieldCheck, Trophy, Sparkles, HardHat } from 'lucide-react';

interface DiggoProfilePageProps {
  onOpenWallet: () => void;
}

export const DiggoProfilePage: React.FC<DiggoProfilePageProps> = ({ onOpenWallet }) => {
  const { state, totalHashrateGh } = useGame();

  return (
    <div className="flex-1 flex flex-col px-4 pt-2 pb-2 max-w-md mx-auto w-full select-none text-white overflow-y-auto">
      {/* Title */}
      <h1 className="text-xl font-black text-center text-white mb-3 tracking-tight font-sans drop-shadow-md">
        Player Profile
      </h1>

      {/* Avatar & User Details */}
      <div className="bg-[#14192b]/95 border border-[#263152] rounded-3xl p-4 flex items-center gap-3.5 mb-3 shadow-lg">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#fef08a] via-[#facc15] to-[#ca8a04] flex items-center justify-center text-slate-950 font-black text-xl shadow-lg border-2 border-white/40">
          👷
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <h2 className="text-base font-black text-white font-sans">{state.firstName}</h2>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <span className="text-xs text-slate-400 font-mono">@{state.username}</span>
          <div className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#1c253d] border border-[#2c3b61] text-[10px] text-[#facc15] font-black uppercase">
            Master Digger Rank
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-2.5 mb-3">
        <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3 shadow-md">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Speed</span>
          <span className="text-lg font-black text-[#facc15] font-sans">
            {(totalHashrateGh / 100).toFixed(2)} TH/s
          </span>
        </div>

        <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3 shadow-md">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Mined</span>
          <span className="text-lg font-black text-white font-sans">
            {state.lifetimeFarmedTokens.toFixed(1)}
          </span>
        </div>
      </div>

      {/* Open Wallet Quick Link */}
      <button
        onClick={onOpenWallet}
        className="w-full py-3 rounded-2xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#eab308] border border-[#fef9c3] text-slate-950 font-black text-xs uppercase tracking-wide shadow-md flex items-center justify-center gap-2 active:scale-98 transition-transform mb-3"
      >
        <span>Open Crypto Wallet & Payouts</span>
      </button>
    </div>
  );
};
