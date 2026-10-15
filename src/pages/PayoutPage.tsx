import React, { useState } from 'react';
import { Cpu, ArrowDownLeft, ArrowUpRight, Copy, Check, Sparkles, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic } from '../utils/telegram';
import { getActiveTelegramId } from '../services/telegram';
import { playFeedback } from '../services/sound';

interface PayoutPageProps {
  usdBalance: number;
  power: number;
  onSuccess: () => void;
}

export const PayoutPage: React.FC<PayoutPageProps> = ({
  usdBalance,
  power,
  onSuccess,
}) => {
  const { t } = useLanguage();
  const activeTelegramId = getActiveTelegramId();
  const [activeMode, setActiveMode] = useState<'payout' | 'deposit'>('payout');
  const [selectedNetwork, setSelectedNetwork] = useState<string | null>(null);
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState<number>(usdBalance > 0.1 ? 0.1 : 0);
  const [depositAmount, setDepositAmount] = useState<number>(5.0);
  const [txHashInput, setTxHashInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const cryptoNetworks = [
    {
      id: 'GRAM',
      name: 'GRAM',
      network: 'TON Network',
      badgeColor: 'from-[#0098ea] via-[#0284c7] to-[#0369a1]',
      glowColor: 'rgba(0, 152, 234, 0.4)',
      address: 'UQDFjYl8n9L0eZ8m1Q-xK7_P20r9u_9W1tS5eXy43Z8qM_9k',
      symbol: 'GRAM',
      minDeposit: '$1.00',
      minPayout: '$0.10',
      memoRequired: true,
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-6 h-6 fill-white">
          <path d="M16 4L4 12l12 16 12-16zM6.8 12.5L16 6.4l9.2 6.1L16 25z"/>
        </svg>
      ),
    },
    {
      id: 'USDT_BEP20',
      name: 'USDT (BEP20)',
      network: 'BNB Smart Chain',
      badgeColor: 'from-[#26a17b] via-[#10b981] to-[#047857]',
      glowColor: 'rgba(38, 161, 123, 0.4)',
      address: '0x48962638891547841B9Db6F08f1b626359556A35',
      symbol: 'USDT',
      minDeposit: '$1.00',
      minPayout: '$0.10',
      memoRequired: false,
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-6 h-6 fill-white font-bold font-mono">
          <path d="M16 4C9.4 4 4 7.6 4 12c0 3.8 4 7 10 7.8v8.2h4v-8.2c6-.8 10-4 10-7.8 0-4.4-5.4-8-12-8zm0 13c-4.4 0-8-1.8-8-4s3.6-4 8-4 8 1.8 8 4-3.6 4-8 4z"/>
        </svg>
      ),
    },
    {
      id: 'USDT_TRC20',
      name: 'USDT (TRC20)',
      network: 'Tron Network',
      badgeColor: 'from-[#26a17b] via-[#059669] to-[#065f46]',
      glowColor: 'rgba(38, 161, 123, 0.4)',
      address: 'TK2aWwX8N97sH5pP4sY92KzK2MvF6gA89T',
      symbol: 'USDT',
      minDeposit: '$1.00',
      minPayout: '$0.10',
      memoRequired: false,
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-6 h-6 fill-white font-bold font-mono">
          <path d="M16 4C9.4 4 4 7.6 4 12c0 3.8 4 7 10 7.8v8.2h4v-8.2c6-.8 10-4 10-7.8 0-4.4-5.4-8-12-8zm0 13c-4.4 0-8-1.8-8-4s3.6-4 8-4 8 1.8 8 4-3.6 4-8 4z"/>
        </svg>
      ),
    },
    {
      id: 'BNB',
      name: 'BNB',
      network: 'BNB Smart Chain',
      badgeColor: 'from-[#f3ba2f] via-[#e5a912] to-[#b37e06]',
      glowColor: 'rgba(243, 186, 47, 0.4)',
      address: '0x48962638891547841B9Db6F08f1b626359556A35',
      symbol: 'BNB',
      minDeposit: '$1.00',
      minPayout: '$0.10',
      memoRequired: false,
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-6 h-6 fill-white">
          <path d="M16 4l4.5 4.5-4.5 4.5-4.5-4.5zM8.5 11.5l4.5 4.5-4.5 4.5-4.5-4.5zM23.5 11.5l4.5 4.5-4.5 4.5-4.5-4.5zM16 19l4.5 4.5-4.5 4.5-4.5-4.5zM16 13.5l2.5 2.5-2.5 2.5-2.5-2.5z"/>
        </svg>
      ),
    },
    {
      id: 'TRX',
      name: 'TRX',
      network: 'Tron Network',
      badgeColor: 'from-[#ef4444] via-[#dc2626] to-[#991b1b]',
      glowColor: 'rgba(239, 68, 68, 0.4)',
      address: 'TK2aWwX8N97sH5pP4sY92KzK2MvF6gA89T',
      symbol: 'TRX',
      minDeposit: '$1.00',
      minPayout: '$0.10',
      memoRequired: false,
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-6 h-6 fill-white">
          <path d="M4 6l23 5-15 17zM18 13.5l6-1.5-12 11.5z"/>
        </svg>
      ),
    },
  ];

  const [isReinvestModalOpen, setIsReinvestModalOpen] = useState(false);
  const [reinvestAmount, setReinvestAmount] = useState<number>(usdBalance > 0 ? usdBalance : 0.1);

  // Sync default reinvest amount
  React.useEffect(() => {
    if (usdBalance > 0) {
      setReinvestAmount(usdBalance);
    }
  }, [usdBalance]);

  // Reinvest USD balance into Power (+5% bonus, 0% commission)
  const handleReinvestSubmit = async () => {
    if (reinvestAmount < 1.0) {
      triggerHaptic('error');
      toast.error('Minimum reinvest is 1 USDT ($1.00 USD)');
      return;
    }

    if (usdBalance < reinvestAmount) {
      triggerHaptic('warning');
      toast.error('Insufficient USD balance');
      return;
    }

    try {
      setIsProcessing(true);
      const res = await api.reinvest(activeTelegramId, reinvestAmount);
      triggerHaptic('success');
      confetti({ particleCount: 55, spread: 65, origin: { y: 0.6 } });
      toast.success(res.message || 'Reinvested successfully with +5% bonus!');
      setIsReinvestModalOpen(false);
      onSuccess();
    } catch (e: any) {
      triggerHaptic('error');
      toast.error(e.response?.data?.error || 'Failed to reinvest');
    } finally {
      setIsProcessing(false);
    }
  };

  const basePowerCalc = Math.floor(reinvestAmount * 10000);
  const bonusPowerCalc = Math.floor(basePowerCalc * 0.05);
  const totalPowerCalc = basePowerCalc + bonusPowerCalc;

  const handleCopyAddress = (addr: string) => {
    triggerHaptic('success');
    navigator.clipboard.writeText(addr);
    setCopied(true);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  // Automated Deposit Verification Handler
  const handleVerifyDeposit = async (networkId: string) => {
    try {
      setIsProcessing(true);
      const res = await api.verifyDeposit(activeTelegramId, networkId, depositAmount, txHashInput);
      triggerHaptic('success');
      confetti({ particleCount: 60, spread: 75, origin: { y: 0.6 } });
      toast.success(res.message || `Deposit of $${depositAmount.toFixed(2)} USD verified & credited!`);
      setSelectedNetwork(null);
      setTxHashInput('');
      onSuccess();
    } catch (e: any) {
      triggerHaptic('error');
      toast.error(e.response?.data?.error || 'Verification failed. Please try again or check Tx Hash.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSimulateDeposit = async (networkId: string) => {
    try {
      setIsProcessing(true);
      const res = await api.simulateDeposit(activeTelegramId, networkId, depositAmount);
      triggerHaptic('success');
      confetti({ particleCount: 50, spread: 70, origin: { y: 0.6 } });
      toast.success(`Deposit of $${depositAmount.toFixed(2)} USD credited!`);
      setSelectedNetwork(null);
      onSuccess();
    } catch (e: any) {
      triggerHaptic('error');
      toast.error('Failed to credit deposit');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleWithdrawSubmit = async (networkId: string) => {
    if (withdrawAmount < 0.1) {
      triggerHaptic('error');
      toast.error('Minimum payout is $0.10 USD');
      return;
    }
    if (usdBalance < withdrawAmount) {
      triggerHaptic('warning');
      toast.error('Insufficient USD balance');
      return;
    }
    if (!withdrawAddress.trim()) {
      triggerHaptic('warning');
      toast.error('Please enter a destination address');
      return;
    }

    try {
      setIsProcessing(true);
      const res = await api.requestPayout(activeTelegramId, networkId, withdrawAddress, withdrawAmount);
      triggerHaptic('success');
      toast.success(res.message || 'Withdrawal request submitted!');
      setSelectedNetwork(null);
      setWithdrawAddress('');
      onSuccess();
    } catch (e: any) {
      triggerHaptic('error');
      toast.error(e.response?.data?.error || 'Failed to submit withdrawal');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto px-1 py-1 flex flex-col items-center select-none">
      {/* 1. Header Title (1:1 with Screenshot) */}
      <h1 className="text-xl font-extrabold text-white text-center mb-3.5 tracking-wide drop-shadow-sm font-sans">
        {activeMode === 'payout' ? (t.payoutTitle || 'Payout') : (t.depositTitle || 'Deposit')}
      </h1>

      {/* 2. Top Card: Reinvest +5% (1:1 with Screenshot) */}
      <div
        onClick={() => {
          playFeedback('select');
          setIsReinvestModalOpen(true);
        }}
        className="w-full max-w-sm mb-3.5 p-3.5 rounded-2xl flex items-center justify-between shadow-[0_6px_20px_rgba(147,51,234,0.35)] active:scale-[0.98] transition-all cursor-pointer border border-purple-400/30"
        style={{
          background: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 50%, #b855f7 100%)',
        }}
      >
        <div className="flex items-center gap-3">
          {/* Glowing Translucent Chip Squircle */}
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/30 shrink-0">
            <Cpu className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-white font-black text-sm tracking-wide">
                {t.reinvestExtraPower || 'Reinvest +5%'}
              </h3>
              <Sparkles className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300" />
            </div>
            <p className="text-purple-100/90 text-[11px] font-medium">0% Commission</p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[10px] text-purple-200/80 block font-medium">
            Balance
          </span>
          <span className="font-cyber font-black text-white text-base">
            ${usdBalance.toFixed(4)}
          </span>
        </div>
      </div>

      {/* 3. Mode Switcher (1:1 with Screenshot) */}
      <div className="w-full max-w-sm flex items-center bg-[#090e1c]/90 p-1 rounded-2xl border border-[#16213c] mb-3.5">
        <button
          onClick={() => {
            playFeedback('tab');
            setActiveMode('payout');
            setSelectedNetwork(null);
          }}
          className={`flex-1 py-2 rounded-xl text-xs font-black tracking-wide transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeMode === 'payout'
              ? 'bg-[#141d33] text-white shadow-sm border border-[#232f52]'
              : 'text-cyan-400 hover:text-cyan-300'
          }`}
        >
          <ArrowUpRight className="w-4 h-4 text-cyan-400" /> {t.payoutTitle || 'Payout'}
        </button>
        <button
          onClick={() => {
            playFeedback('tab');
            setActiveMode('deposit');
            setSelectedNetwork(null);
          }}
          className={`flex-1 py-2 rounded-xl text-xs font-black tracking-wide transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeMode === 'deposit'
              ? 'bg-[#141d33] text-white shadow-sm border border-[#232f52]'
              : 'text-cyan-400 hover:text-cyan-300'
          }`}
        >
          <ArrowDownLeft className="w-4 h-4 text-cyan-400" /> {t.depositTitle || 'Deposit'}
        </button>
      </div>

      {/* Official Payouts Proof Channel Banner */}
      <a
        href="https://t.me/TeslaMiningPayouts"
        target="_blank"
        rel="noopener noreferrer"
        className="w-full max-w-sm mb-3.5 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-950/70 via-emerald-900/40 to-cyan-950/70 border border-emerald-500/40 flex items-center justify-between shadow-[0_4px_15px_rgba(16,185,129,0.15)] active:scale-[0.98] transition-all cursor-pointer group"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 font-bold text-sm shadow-inner shrink-0">
            💸
          </div>
          <div>
            <div className="text-white font-extrabold text-xs flex items-center gap-1.5">
              Live Payout Proofs <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
            </div>
            <div className="text-emerald-300/80 text-[11px] font-medium">
              View verified receipts on @TeslaMiningPayouts
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-emerald-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
      </a>

      {/* 4. Crypto Options List (Single Cohesive Card 1:1 with Screenshot) */}
      <div className="w-full max-w-sm bg-[#090e1d]/95 backdrop-blur-md border border-[#16213c] rounded-3xl overflow-hidden shadow-2xl divide-y divide-[#151f38]">
        {cryptoNetworks.map((net) => {
          const isSelected = selectedNetwork === net.id;
          return (
            <div key={net.id} className="transition-colors hover:bg-white/[0.02]">
              <div
                onClick={() => {
                  playFeedback('select');
                  setSelectedNetwork(isSelected ? null : net.id);
                }}
                className="flex items-center justify-between px-4 py-3.5 cursor-pointer select-none"
              >
                <div className="flex items-center gap-3.5">
                  {/* Circular 3D Icon Badge */}
                  <div
                    className={`w-11 h-11 rounded-full bg-gradient-to-tr ${net.badgeColor} flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.4)] border border-white/20 shrink-0`}
                  >
                    {net.iconSvg}
                  </div>

                  <div>
                    <h4 className="text-white font-extrabold text-[15px] tracking-wide">
                      {net.name}
                    </h4>
                    <p className="text-slate-400 text-xs font-medium">
                      Network: <span className="text-slate-300">{net.network.replace(' Network', '').replace(' Smart Chain', '')}</span>
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-cyan-400 font-black text-xs uppercase tracking-wider block">
                    {activeMode === 'payout' ? (t.withdraw || 'WITHDRAW') : (t.deposit || 'DEPOSIT')}
                  </span>
                  <span className="text-slate-400 text-[11px] font-medium block">
                    Min: {activeMode === 'payout' ? net.minPayout : net.minDeposit}
                  </span>
                </div>
              </div>

              {/* Expandable Action Drawer */}
              {isSelected && (
                <div className="px-4 pb-4 pt-2 bg-[#060a14] border-t border-[#131b32] space-y-3 animate-in fade-in duration-150">
                  {activeMode === 'payout' ? (
                    /* WITHDRAW FORM */
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-400 mb-1">
                          Destination {net.name} Wallet Address:
                        </label>
                        <input
                          type="text"
                          placeholder={`Enter your ${net.name} address`}
                          value={withdrawAddress}
                          onChange={(e) => setWithdrawAddress(e.target.value)}
                          className="w-full bg-[#0b1020] border border-[#1d2948] rounded-xl px-3 py-2 text-white text-xs font-mono focus:border-cyan-400 outline-none"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[11px] font-bold text-gray-400 mb-1">
                          <span>Withdraw Amount (USD):</span>
                          <span>Max: ${usdBalance.toFixed(4)}</span>
                        </div>
                        <div className="relative">
                          <input
                            type="number"
                            min="0.10"
                            step="0.01"
                            value={withdrawAmount || ''}
                            onChange={(e) => setWithdrawAmount(Number(e.target.value))}
                            className="w-full bg-[#0b1020] border border-[#1d2948] rounded-xl px-3 py-2 text-white text-sm font-cyber font-bold focus:border-cyan-400 outline-none"
                          />
                          <button
                            onClick={() => setWithdrawAmount(usdBalance)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold bg-[#17223e] hover:bg-[#202e52] px-2 py-1 rounded text-cyan-300"
                          >
                            MAX
                          </button>
                        </div>
                      </div>

                      <button
                        onClick={() => handleWithdrawSubmit(net.id)}
                        disabled={isProcessing}
                        className="w-full py-3 rounded-xl font-black text-white text-xs tracking-wider uppercase transition-all duration-150 cursor-pointer border border-cyan-400/40 active:scale-[0.98]"
                        style={{
                          background: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)',
                          boxShadow: '0 4px 12px rgba(14,165,233,0.4)',
                        }}
                      >
                        {isProcessing ? 'Processing...' : `Confirm Withdrawal ($${withdrawAmount.toFixed(2)})`}
                      </button>
                    </div>
                  ) : (
                    /* DEPOSIT FORM */
                    <div className="space-y-3">
                      <div className="p-2.5 bg-[#0b1020] border border-[#1a2542] rounded-xl text-left">
                        <span className="block text-[10px] font-bold text-gray-400 uppercase">
                          Official Deposit Address ({net.name})
                        </span>
                        <div className="flex items-center justify-between mt-1 gap-2">
                          <span className="font-mono text-xs text-cyan-200 truncate select-all">
                            {net.address}
                          </span>
                          <button
                            onClick={() => handleCopyAddress(net.address)}
                            className="p-1.5 rounded-lg bg-[#141e38] text-white hover:bg-[#1d2a4e] shrink-0"
                            title="Copy Address"
                          >
                            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-300" />}
                          </button>
                        </div>
                      </div>

                      {/* Required Comment / Memo for automatic verification */}
                      <div className="p-2.5 bg-[#0a1226] border border-cyan-800/40 rounded-xl text-left">
                        <div className="flex items-center justify-between">
                          <span className="block text-[10px] font-bold text-cyan-300 uppercase">
                            Required Transfer Comment / Memo:
                          </span>
                          <span className="text-[10px] text-amber-300 font-extrabold">AUTO-VERIFY</span>
                        </div>
                        <div className="flex items-center justify-between mt-1 gap-2">
                          <span className="font-mono text-xs font-black text-white select-all">
                            {activeTelegramId}
                          </span>
                          <button
                            onClick={() => handleCopyAddress(activeTelegramId)}
                            className="px-2 py-1 rounded-lg bg-[#141e38] text-xs font-bold text-cyan-300 hover:bg-[#1d2a4e] shrink-0"
                          >
                            Copy Memo
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1 leading-tight">
                          *Include this comment when sending from your wallet for instant 100% automated credit.
                        </p>
                      </div>

                      {net.id === 'GRAM' && (
                        <button
                          onClick={() => {
                            window.open(`ton://transfer/${net.address}?text=${activeTelegramId}`, '_blank');
                          }}
                          className="w-full py-2.5 rounded-xl font-black text-white text-xs tracking-wide uppercase transition-all duration-150 cursor-pointer border border-cyan-400/40 active:scale-[0.98] flex items-center justify-center gap-1.5"
                          style={{
                            background: 'linear-gradient(180deg, #0284c7 0%, #0369a1 100%)',
                          }}
                        >
                          <span>Open in Telegram Wallet / Tonkeeper</span>
                        </button>
                      )}

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-gray-400">
                            Select or Enter Deposit Amount (USD):
                          </span>
                          <span className="text-[10px] text-emerald-400 font-bold">Min: $1.00</span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[1, 5, 10, 50].map((amt) => (
                            <button
                              key={amt}
                              onClick={() => {
                                playFeedback('select');
                                setDepositAmount(amt);
                              }}
                              className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                                depositAmount === amt
                                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md'
                                  : 'bg-[#111930] text-gray-300 hover:text-white'
                              }`}
                            >
                              ${amt}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Optional Transaction Hash for Instant Blockchain Verification */}
                      <div className="space-y-1 text-left">
                        <label className="text-[10px] font-bold text-slate-400 block">
                          Transaction Hash / TXID (Optional for Auto-Check):
                        </label>
                        <input
                          type="text"
                          value={txHashInput}
                          onChange={(e) => setTxHashInput(e.target.value)}
                          placeholder="Paste 0x... or TXID from wallet"
                          className="w-full bg-[#0b1020] border border-[#1a2542] focus:border-cyan-400 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none font-mono placeholder:text-slate-600"
                        />
                      </div>

                      {/* Automated Verification Button */}
                      <button
                        onClick={() => handleVerifyDeposit(net.id)}
                        disabled={isProcessing}
                        className="w-full py-3 rounded-xl font-black text-white text-xs tracking-wider uppercase transition-all duration-150 cursor-pointer border border-emerald-400/40 active:scale-[0.98] shadow-lg flex items-center justify-center gap-1.5"
                        style={{
                          background: 'linear-gradient(180deg, #10b981 0%, #047857 100%)',
                          boxShadow: '0 4px 14px rgba(16,185,129,0.4)',
                        }}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
                        <span>{isProcessing ? 'Verifying...' : `Verify Deposit ($${depositAmount.toFixed(2)} USD)`}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 5. Reinvest Confirmation Modal */}
      {isReinvestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in select-none">
          <div className="w-full max-w-[340px] max-h-[85vh] overflow-y-auto bg-[#0a0f1e] border border-[#1d2b4e] rounded-3xl p-5 text-white shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-[#18233f]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white">Reinvest Balance</h3>
                  <span className="text-[10px] text-purple-300 font-bold">+5% Bonus Power • 0% Fee</span>
                </div>
              </div>
              <button
                onClick={() => setIsReinvestModalOpen(false)}
                className="text-slate-400 hover:text-white w-7 h-7 flex items-center justify-center rounded-lg bg-[#141d33] border border-[#202e52]"
              >
                ✕
              </button>
            </div>

            <div className="py-4 space-y-3.5 text-xs">
              {/* Current Balance */}
              <div className="bg-[#060914] p-3 rounded-2xl border border-[#16213c] flex items-center justify-between">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Available USD Balance</span>
                  <span className="text-white font-cyber font-black text-base">${usdBalance.toFixed(4)} USD</span>
                </div>
                <button
                  type="button"
                  onClick={() => setReinvestAmount(usdBalance)}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#141e38] text-cyan-300 border border-[#203058] hover:bg-[#1b284c] cursor-pointer"
                >
                  USE MAX
                </button>
              </div>

              {/* Amount to Reinvest */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-slate-300 font-extrabold text-xs block">
                    Amount to Reinvest (USD):
                  </label>
                  <span className="text-[10px] text-purple-300 font-bold">
                    Min: 1 USDT ($1.00)
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    step="0.10"
                    min="1.00"
                    value={reinvestAmount || ''}
                    onChange={(e) => setReinvestAmount(Number(e.target.value))}
                    className="w-full bg-[#060914] border border-[#18233f] focus:border-purple-400 rounded-xl px-3 py-2 text-white font-cyber font-black text-lg outline-none"
                    placeholder="1.00"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                    USD
                  </span>
                </div>
              </div>

              {/* Breakdown Preview */}
              <div className="bg-[#0b0f22] p-3 rounded-2xl border border-purple-900/40 space-y-2">
                <div className="flex items-center justify-between text-slate-300">
                  <span>Base Hashrate (10k / $1):</span>
                  <span className="font-cyber font-bold">{basePowerCalc.toLocaleString()} Power</span>
                </div>
                <div className="flex items-center justify-between text-yellow-300">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Reinvest Bonus (+5%):
                  </span>
                  <span className="font-cyber font-bold">+{bonusPowerCalc.toLocaleString()} Power</span>
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-[#1a2342] text-sm font-extrabold text-white">
                  <span>Total Power Received:</span>
                  <span className="text-purple-300 font-cyber font-black text-base">
                    {totalPowerCalc.toLocaleString()} Power
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={handleReinvestSubmit}
              disabled={isProcessing || reinvestAmount <= 0 || usdBalance < reinvestAmount}
              className="w-full py-3.5 rounded-2xl font-black text-white text-xs tracking-wider uppercase transition-all duration-150 cursor-pointer border border-purple-400/40 active:translate-y-0.5 disabled:opacity-50"
              style={{
                background: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 50%, #c026d3 100%)',
                boxShadow: '0 4px 14px rgba(147,51,234,0.4)',
              }}
            >
              {isProcessing ? 'PROCESSING...' : `CONFIRM REINVEST (+$${reinvestAmount.toFixed(2)} USD)`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};


