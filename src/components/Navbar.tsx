import React from 'react';
import { useGame } from '../context/GameContext';
import { Wallet, DollarSign, Coins, ShieldCheck } from 'lucide-react';

interface NavbarProps {
  onOpenWallet: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenWallet }) => {
  const { state } = useGame();

  return (
    <header className="w-full max-w-md mx-auto px-4 py-3 flex items-center justify-between border-b border-slate-800/80 bg-[#060913]/90 backdrop-blur-md sticky top-0 z-30">
      {/* User profile info */}
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-cyan-500/20 border border-cyan-400/30">
          {state.firstName ? state.firstName.charAt(0).toUpperCase() : 'N'}
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-1">
            <span className="text-xs font-bold text-white tracking-tight">{state.firstName || 'Miner'}</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <span className="text-[10px] text-slate-400 font-mono">@{state.username}</span>
        </div>
      </div>

      {/* Live Financial Balances */}
      <div className="flex items-center gap-2">
        {/* $NEURON Mined Token Balance */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-cyan-500/20">
          <Coins className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-bold text-white font-mono">
            {state.tokenBalance.toLocaleString()}
          </span>
        </div>

        {/* Liquid USDT Balance (Click opens Wallet) */}
        <button
          onClick={onOpenWallet}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-300 transition-colors shadow-sm"
        >
          <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-xs font-bold font-mono">
            {state.usdtBalance.toFixed(2)}
          </span>
          <span className="text-[10px] font-semibold text-emerald-400/80">USDT</span>
        </button>
      </div>
    </header>
  );
};
