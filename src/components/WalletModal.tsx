import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { Wallet, X, ArrowUpFromLine, ArrowDownToLine, Copy, Check } from 'lucide-react';
import toast from 'react-hot-toast';

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WalletModal: React.FC<WalletModalProps> = ({ isOpen, onClose }) => {
  const { state, requestWithdrawal, depositUsdt } = useGame();
  const [activeTab, setActiveTab] = useState<'withdraw' | 'deposit'>('withdraw');
  const [withdrawAddress, setWithdrawAddress] = useState(state.walletAddress || '');
  const [withdrawAmount, setWithdrawAmount] = useState('1.0');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(withdrawAmount) || 0;
    requestWithdrawal(amt, withdrawAddress);
  };

  const depositAddress = 'EQBvW8Z5huBkMJYdhlughvD6SpklzYyRGRLHp6GvJMAdp';

  const handleCopy = () => {
    navigator.clipboard.writeText(depositAddress);
    setCopied(true);
    toast.success('Address copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center select-none animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-[#121625] border-t sm:border border-[#2d3856] rounded-t-[32px] sm:rounded-3xl p-5 shadow-2xl flex flex-col max-h-[85vh] text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#252f4a]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#facc15] flex items-center justify-center text-slate-950 font-bold">
              👛
            </div>
            <div>
              <h2 className="text-base font-black text-white font-sans">Crypto Wallet</h2>
              <p className="text-[11px] text-slate-400">Available: ${state.usdtBalance.toFixed(4)} USD</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#1e2538] flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex bg-[#0e1220] p-1 rounded-xl border border-[#232d4a] my-3">
          <button
            onClick={() => setActiveTab('withdraw')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'withdraw'
                ? 'bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#eab308] text-slate-950 font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Withdraw Payout
          </button>
          <button
            onClick={() => setActiveTab('deposit')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'deposit'
                ? 'bg-gradient-to-b from-[#38bdf8] via-[#0ea5e9] to-[#0284c7] text-white font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Deposit Crypto
          </button>
        </div>

        {/* Withdraw Section */}
        {activeTab === 'withdraw' && (
          <form onSubmit={handleWithdraw} className="space-y-3">
            <div>
              <label className="text-[11px] text-slate-400 mb-1 block">Destination TON / USDT Address</label>
              <input
                type="text"
                value={withdrawAddress}
                onChange={(e) => setWithdrawAddress(e.target.value)}
                placeholder="EQ... or 0x..."
                className="w-full p-2.5 rounded-xl bg-[#0e1220] border border-[#232d4a] text-xs font-mono text-white outline-none focus:border-[#facc15]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>Amount (USD)</span>
                <span>Balance: ${state.usdtBalance.toFixed(2)}</span>
              </div>
              <input
                type="number"
                step="0.1"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#0e1220] border border-[#232d4a] text-sm font-mono font-bold text-white outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#eab308] border border-[#fef9c3] text-slate-950 font-black text-xs uppercase tracking-wide shadow-md active:scale-98"
            >
              Confirm Cashout
            </button>
          </form>
        )}

        {/* Deposit Section */}
        {activeTab === 'deposit' && (
          <div className="space-y-3">
            <span className="text-xs text-slate-400 block">Personal TON Deposit Address:</span>
            <div className="p-2.5 bg-[#0e1220] rounded-xl border border-[#232d4a] font-mono text-xs text-cyan-300 break-all">
              {depositAddress}
            </div>

            <button
              onClick={handleCopy}
              className="w-full py-2 rounded-xl bg-slate-800 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy Address'}</span>
            </button>

            <div className="pt-2 border-t border-[#252f4a]">
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Instant Test Credit:</span>
              <div className="grid grid-cols-3 gap-2">
                {[5, 20, 50].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => depositUsdt(amt)}
                    className="py-1 rounded-lg bg-[#181e33] border border-[#2b3759] text-xs font-bold font-mono text-[#facc15]"
                  >
                    +{amt} USD
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
