import React from 'react';
import { useGame } from '../context/GameContext';
import { Wallet } from 'lucide-react';

interface DiggoHeaderProps {
  onOpenWallet: () => void;
}

export const DiggoHeader: React.FC<DiggoHeaderProps> = ({ onOpenWallet }) => {
  return (
    <header className="w-full max-w-md mx-auto px-4 pt-3 pb-1 flex items-center justify-between select-none">
      {/* Left: Synced status pill */}
      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1c2237]/80 border border-[#2e3756] shadow-sm backdrop-blur-md">
        <span className="w-2.5 h-2.5 rounded-full bg-[#22c55e] animate-pulse shadow-[0_0_8px_#22c55e]" />
        <span className="text-xs font-bold text-white tracking-wide">Synced</span>
      </div>

      {/* Right: Glossy 3D Yellow Wallet button */}
      <button
        onClick={onOpenWallet}
        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#eab308] border border-[#fef9c3] shadow-[0_4px_10px_rgba(234,179,8,0.35)] active:scale-95 transition-transform"
      >
        {/* Wallet / Coin icon */}
        <div className="w-4 h-4 rounded bg-[#ca8a04] flex items-center justify-center text-white text-[10px]">
          👛
        </div>
        <span className="text-xs font-black text-slate-900 tracking-wide font-sans">
          Wallet
        </span>
      </button>
    </header>
  );
};
