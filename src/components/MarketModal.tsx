import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { Store, Flame, RefreshCw, ArrowRightLeft, X, Check } from 'lucide-react';
import { SWAP_RATE } from '../constants/gameData';
import toast from 'react-hot-toast';

interface MarketModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MarketModal: React.FC<MarketModalProps> = ({ isOpen, onClose }) => {
  const {
    state,
    swapTokensToUsdt,
    activateOverclock,
    activateAutoReboot,
    isOverclockActive,
  } = useGame();

  const [sellAmount, setSellAmount] = useState('10000');

  if (!isOpen) return null;

  const handleSell = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(sellAmount);
    if (!amt || amt <= 0) {
      toast.error('Enter valid amount');
      return;
    }
    swapTokensToUsdt(amt);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center select-none animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-[#121625] border-t sm:border border-[#2d3856] rounded-t-[32px] sm:rounded-3xl p-5 shadow-2xl flex flex-col max-h-[85vh] text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#252f4a]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#38bdf8] flex items-center justify-center text-slate-950">
              <Store className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h2 className="text-base font-black text-white font-sans">Neuron Market</h2>
              <p className="text-[11px] text-slate-400">Sell tokens & acquire mining boosters</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#1e2538] flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-4 py-3 flex-1">
          {/* Sell Tokens Card */}
          <form onSubmit={handleSell} className="bg-[#181e33] border border-[#2b3759] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-white">Sell NEURON to USD</span>
              <span className="text-[10px] text-cyan-400 font-mono font-bold">
                10,000 = $1.00
              </span>
            </div>

            <div className="bg-[#0e1220] p-3 rounded-xl border border-[#232d4a]">
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>Amount to Sell</span>
                <button
                  type="button"
                  onClick={() => setSellAmount(String(Math.floor(state.tokenBalance)))}
                  className="text-[#facc15] font-bold hover:underline"
                >
                  MAX: {Math.floor(state.tokenBalance).toLocaleString()}
                </button>
              </div>
              <input
                type="number"
                value={sellAmount}
                onChange={(e) => setSellAmount(e.target.value)}
                className="w-full bg-transparent text-lg font-mono font-bold text-white outline-none"
                placeholder="10000"
              />
            </div>

            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Receive USD:</span>
              <span className="font-bold text-[#facc15] text-sm">
                +${((parseFloat(sellAmount) || 0) / SWAP_RATE).toFixed(4)}
              </span>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-b from-[#38bdf8] via-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] text-white font-black text-xs uppercase tracking-wide shadow-md active:scale-98"
            >
              Sell Tokens Now
            </button>
          </form>

          {/* Overclock Booster */}
          <div className="bg-[#181e33] border border-[#2b3759] rounded-2xl p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-500/30">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white font-sans">2X Speed Overclock</h4>
                <p className="text-[10px] text-slate-400">Doubles mining rate for 6 hours</p>
              </div>
            </div>

            <button
              onClick={activateOverclock}
              disabled={isOverclockActive}
              className={`py-1.5 px-3 rounded-xl font-bold text-xs ${
                isOverclockActive
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#eab308] text-slate-950 font-black'
              }`}
            >
              {isOverclockActive ? 'ACTIVE' : '$2.00 USD'}
            </button>
          </div>

          {/* Auto-Reboot Pass */}
          <div className="bg-[#181e33] border border-[#2b3759] rounded-2xl p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center border border-cyan-500/30">
                <RefreshCw className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white font-sans">Auto-Collect Robot</h4>
                <p className="text-[10px] text-slate-400">Claims rewards automatically 24/7 (7 days)</p>
              </div>
            </div>

            <button
              onClick={activateAutoReboot}
              disabled={state.autoRebootActive}
              className={`py-1.5 px-3 rounded-xl font-bold text-xs ${
                state.autoRebootActive
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                  : 'bg-gradient-to-b from-[#38bdf8] via-[#0ea5e9] to-[#0284c7] text-white font-black'
              }`}
            >
              {state.autoRebootActive ? 'ACTIVE' : '$3.50 USD'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
