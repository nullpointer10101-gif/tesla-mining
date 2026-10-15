import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { SWAP_RATE, MIN_WITHDRAW_USDT } from '../constants/gameData';
import {
  Wallet,
  ArrowRightLeft,
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Coins,
  DollarSign,
} from 'lucide-react';
import toast from 'react-hot-toast';

export const WalletPage: React.FC = () => {
  const { state, swapTokensToUsdt, depositUsdt, requestWithdrawal } = useGame();

  const [activeTab, setActiveTab] = useState<'swap' | 'deposit' | 'withdraw' | 'history'>('swap');

  // Swap State
  const [sellAmount, setSellAmount] = useState<string>('10000');
  const numericSellAmount = parseFloat(sellAmount) || 0;
  const estimatedUsdtReceive = (numericSellAmount / SWAP_RATE).toFixed(4);

  // Deposit State
  const [depositNetwork, setDepositNetwork] = useState<'TON' | 'TRC20'>('TON');
  const [copiedAddress, setCopiedAddress] = useState(false);
  const sampleDepositAddress =
    depositNetwork === 'TON'
      ? 'EQBvW8Z5huBkMJYdhlughvD6SpklzYyRGRLHp6GvJMAdp'
      : 'TXLaErgiLp71Svs9eSJSur8P86FXZyxlZy6xYdmWfW';

  // Withdraw State
  const [withdrawAddress, setWithdrawAddress] = useState<string>(state.walletAddress || '');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('5.0');
  const [withdrawNetwork, setWithdrawNetwork] = useState<'TON' | 'TRC20'>('TON');

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAddress(true);
    toast.success('Address copied to clipboard!');
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleSwap = (e: React.FormEvent) => {
    e.preventDefault();
    if (numericSellAmount <= 0) {
      toast.error('Enter a valid amount to sell');
      return;
    }
    swapTokensToUsdt(numericSellAmount);
  };

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(withdrawAmount) || 0;
    requestWithdrawal(amount, withdrawAddress);
  };

  return (
    <div className="flex flex-col px-4 pb-24 pt-3 max-w-md mx-auto w-full">
      {/* Title */}
      <div className="mb-3">
        <h1 className="text-lg font-black text-white tracking-tight flex items-center gap-1.5">
          <Wallet className="w-5 h-5 text-emerald-400" />
          <span>Finance & Crypto Wallet</span>
        </h1>
        <p className="text-xs text-slate-400">
          Sell farmed tokens, deposit capital & withdraw USDT
        </p>
      </div>

      {/* Primary Balances Header */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        {/* Token Balance Card */}
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-cyan-500/20 shadow-md">
          <div className="flex items-center gap-1.5 text-slate-400 text-[10px] uppercase font-bold mb-1">
            <Coins className="w-3.5 h-3.5 text-cyan-400" />
            <span>Mined Tokens</span>
          </div>
          <div className="text-xl font-black text-white font-mono">
            {state.tokenBalance.toLocaleString()}
          </div>
          <span className="text-[10px] text-cyan-400 font-mono">
            ≈ ${(state.tokenBalance / SWAP_RATE).toFixed(2)} USDT
          </span>
        </div>

        {/* USDT Cashout Balance Card */}
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-emerald-500/20 shadow-md">
          <div className="flex items-center gap-1.5 text-slate-400 text-[10px] uppercase font-bold mb-1">
            <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
            <span>Liquid Balance</span>
          </div>
          <div className="text-xl font-black text-emerald-400 font-mono">
            ${state.usdtBalance.toFixed(2)}
          </div>
          <span className="text-[10px] text-emerald-300 font-mono">Available for Cashout</span>
        </div>
      </div>

      {/* Segmented Controller Navigation */}
      <div className="grid grid-cols-4 gap-1 p-1 bg-slate-950 rounded-2xl border border-slate-800 mb-4 text-xs font-bold">
        <button
          onClick={() => setActiveTab('swap')}
          className={`py-2 rounded-xl transition-all flex items-center justify-center gap-1 ${
            activeTab === 'swap'
              ? 'bg-cyan-500 text-slate-950 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ArrowRightLeft className="w-3.5 h-3.5" />
          <span>Sell</span>
        </button>
        <button
          onClick={() => setActiveTab('deposit')}
          className={`py-2 rounded-xl transition-all flex items-center justify-center gap-1 ${
            activeTab === 'deposit'
              ? 'bg-cyan-500 text-slate-950 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ArrowDownToLine className="w-3.5 h-3.5" />
          <span>Deposit</span>
        </button>
        <button
          onClick={() => setActiveTab('withdraw')}
          className={`py-2 rounded-xl transition-all flex items-center justify-center gap-1 ${
            activeTab === 'withdraw'
              ? 'bg-emerald-500 text-slate-950 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ArrowUpFromLine className="w-3.5 h-3.5" />
          <span>Withdraw</span>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`py-2 rounded-xl transition-all flex items-center justify-center gap-1 ${
            activeTab === 'history'
              ? 'bg-purple-500 text-white shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Ledger</span>
        </button>
      </div>

      {/* TAB 1: SELL TOKENS (SWAP DESK) */}
      {activeTab === 'swap' && (
        <form onSubmit={handleSwap} className="glass-card rounded-2xl p-4 border border-cyan-500/20 shadow-xl space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white uppercase tracking-wider">Sell Tokens to USDT</span>
            <span className="font-mono text-cyan-400 text-[11px]">
              Rate: 10,000 $NEURON = 1.00 USDT
            </span>
          </div>

          {/* Sell Input */}
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
              <span>You Sell ($NEURON)</span>
              <button
                type="button"
                onClick={() => setSellAmount(String(state.tokenBalance))}
                className="text-cyan-400 font-bold hover:underline"
              >
                MAX: {state.tokenBalance.toLocaleString()}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <input
                type="number"
                value={sellAmount}
                onChange={(e) => setSellAmount(e.target.value)}
                placeholder="0"
                className="bg-transparent text-xl font-black font-mono text-white outline-none w-full"
              />
              <span className="text-xs font-bold text-slate-300 ml-2 font-mono">$NEURON</span>
            </div>
          </div>

          {/* Conversion Indicator */}
          <div className="flex justify-center -my-1">
            <div className="p-1.5 rounded-full bg-slate-800 text-cyan-400 border border-slate-700">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
          </div>

          {/* Receive Output */}
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="text-[11px] text-slate-400 mb-1">You Receive (USDT)</div>
            <div className="flex items-center justify-between">
              <span className="text-xl font-black font-mono text-emerald-400">
                +${estimatedUsdtReceive}
              </span>
              <span className="text-xs font-bold text-emerald-400 ml-2 font-mono">USDT</span>
            </div>
          </div>

          {/* Preset Buttons */}
          <div className="grid grid-cols-4 gap-1.5 text-xs font-mono">
            {[1000, 5000, 10000, 50000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSellAmount(String(preset))}
                className="py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-center font-bold"
              >
                {preset >= 1000 ? `${preset / 1000}k` : preset}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={state.tokenBalance < numericSellAmount || numericSellAmount <= 0}
            className={`w-full py-3.5 rounded-xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all ${
              state.tokenBalance >= numericSellAmount && numericSellAmount > 0
                ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 active:scale-98'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
            }`}
          >
            <span>SELL TOKENS NOW</span>
          </button>
        </form>
      )}

      {/* TAB 2: DEPOSIT USDT */}
      {activeTab === 'deposit' && (
        <div className="glass-card rounded-2xl p-4 border border-cyan-500/20 shadow-xl space-y-3.5">
          <div className="text-xs font-bold text-white uppercase tracking-wider">
            Deposit USDT to Upgrade Hashrate
          </div>

          {/* Network Selection */}
          <div className="flex gap-2">
            {(['TON', 'TRC20'] as const).map((net) => (
              <button
                key={net}
                type="button"
                onClick={() => setDepositNetwork(net)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                  depositNetwork === net
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                USDT ({net})
              </button>
            ))}
          </div>

          {/* Deposit Address Box */}
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
            <span className="text-[10px] text-slate-500 uppercase font-mono block">
              Your Personal {depositNetwork} Deposit Address
            </span>
            <div className="font-mono text-xs text-white break-all bg-slate-900 p-2 rounded-lg border border-slate-800">
              {sampleDepositAddress}
            </div>

            <button
              onClick={() => handleCopy(sampleDepositAddress)}
              className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              {copiedAddress ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedAddress ? 'Copied!' : 'Copy Address'}</span>
            </button>
          </div>

          {/* Test Deposit Sandbox Simulator */}
          <div className="pt-2 border-t border-slate-800/80">
            <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1.5">
              Instant Simulation Deposit (Dev & Test):
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[5, 20, 50].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => depositUsdt(amt)}
                  className="py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold transition-colors"
                >
                  +{amt} USDT
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: WITHDRAW CASH */}
      {activeTab === 'withdraw' && (
        <form onSubmit={handleWithdraw} className="glass-card rounded-2xl p-4 border border-emerald-500/20 shadow-xl space-y-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white uppercase tracking-wider">Withdraw USDT</span>
            <span className="text-[11px] text-emerald-400 font-mono font-bold">
              Min: {MIN_WITHDRAW_USDT} USDT
            </span>
          </div>

          {/* Network Selection */}
          <div className="flex gap-2">
            {(['TON', 'TRC20'] as const).map((net) => (
              <button
                key={net}
                type="button"
                onClick={() => setWithdrawNetwork(net)}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  withdrawNetwork === net
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                USDT ({net})
              </button>
            ))}
          </div>

          {/* Address Input */}
          <div className="space-y-1">
            <label className="text-[11px] text-slate-400">Destination {withdrawNetwork} Address</label>
            <input
              type="text"
              value={withdrawAddress}
              onChange={(e) => setWithdrawAddress(e.target.value)}
              placeholder={`Enter your ${withdrawNetwork} wallet address`}
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white outline-none focus:border-emerald-500"
            />
          </div>

          {/* Amount Input */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Withdrawal Amount (USDT)</span>
              <span>Available: ${state.usdtBalance.toFixed(2)}</span>
            </div>
            <div className="flex items-center bg-slate-950 rounded-xl border border-slate-800 px-3 py-2">
              <input
                type="number"
                step="0.1"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="5.0"
                className="w-full bg-transparent text-sm font-mono font-bold text-white outline-none"
              />
              <button
                type="button"
                onClick={() => setWithdrawAmount(String(state.usdtBalance))}
                className="text-xs text-emerald-400 font-bold ml-2 hover:underline"
              >
                ALL
              </button>
            </div>
          </div>

          {/* Fee & Network Note */}
          <div className="text-[10px] text-slate-400 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/60 space-y-1 font-mono">
            <div className="flex justify-between">
              <span>Estimated Network Fee:</span>
              <span className="text-slate-300">0.00 USDT</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Time:</span>
              <span className="text-emerald-400">~5-15 Minutes</span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-98 transition-all"
          >
            CONFIRM & SUBMIT WITHDRAWAL
          </button>
        </form>
      )}

      {/* TAB 4: TRANSACTION LEDGER */}
      {activeTab === 'history' && (
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
            Financial Ledger ({state.transactions.length})
          </div>

          {state.transactions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 bg-slate-900/40 rounded-2xl border border-slate-800">
              No transactions recorded yet.
            </div>
          ) : (
            state.transactions.map((tx) => (
              <div
                key={tx.id}
                className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`p-2 rounded-xl text-xs font-bold ${
                      tx.type === 'CLAIM'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : tx.type === 'SWAP'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : tx.type === 'WITHDRAW'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-purple-500/20 text-purple-300'
                    }`}
                  >
                    {tx.type}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">{tx.note || tx.type}</div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-bold font-mono text-white">
                    {tx.type === 'WITHDRAW' ? '-' : '+'}
                    {tx.amount.toLocaleString()} {tx.currency}
                  </div>
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold ${
                      tx.status === 'COMPLETED'
                        ? 'bg-emerald-950 text-emerald-400'
                        : 'bg-amber-950 text-amber-400'
                    }`}
                  >
                    {tx.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
