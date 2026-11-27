import React, { useState } from 'react';
import {
  Cpu,
  ArrowDownLeft,
  ArrowUpRight,
  Copy,
  Check,
  Sparkles,
  ChevronRight,
  Lock,
  Gift,
  ShieldAlert,
  ShieldCheck,
  Clock,
  Tv,
  Eye,
  Zap,
  AlertTriangle,
  PlayCircle
} from 'lucide-react';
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
  totalDepositedUsd?: number;
  onSuccess: () => void;
}

export const PayoutPage: React.FC<PayoutPageProps> = ({
  usdBalance,
  power,
  totalDepositedUsd = 0,
  onSuccess,
}) => {
  const { t } = useLanguage();
  const activeTelegramId = getActiveTelegramId();
  const [activeMode, setActiveMode] = useState<'payout' | 'deposit'>(() => {
    if (typeof window !== 'undefined') {
      const mode = new URLSearchParams(window.location.search).get('mode');
      if (mode === 'payout') return 'payout';
    }
    return 'deposit';
  });
  const [selectedNetwork, setSelectedNetwork] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('net') || 'GRAM';
    }
    return 'GRAM';
  });
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState<number>(usdBalance > 0.1 ? 0.1 : 0);
  const [depositAmount, setDepositAmount] = useState<number>(10.0);
  const [copied, setCopied] = useState(false);
  const [copiedMemo, setCopiedMemo] = useState(false);
  const [depositTxHash, setDepositTxHash] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Dynamic Deposit Perks & Daily Yield Projections (10.0% Daily Yield base)
  const getDepositRewardTier = (amt: number) => {
    if (amt >= 50) {
      return {
        instantBonus: 12.5,
        dailyYield: 5.0,
        monthlyTotal: 162.5,
        badge: '🔥 VIP WHALE (25% BONUS)',
      };
    }
    if (amt >= 15) {
      return {
        instantBonus: 5.0,
        dailyYield: 1.5,
        monthlyTotal: 50.0,
        badge: '🎁 MEGA GIFT (+$5 FREE BONUS)',
      };
    }
    if (amt >= 10) {
      return {
        instantBonus: 2.0,
        dailyYield: 1.0,
        monthlyTotal: 32.0,
        badge: '⭐ BEST VALUE (+20% CASHBACK)',
      };
    }
    if (amt >= 5) {
      return {
        instantBonus: 0.75,
        dailyYield: 0.5,
        monthlyTotal: 15.75,
        badge: '⚡ POPULAR (+15% BONUS)',
      };
    }
    if (amt >= 3) {
      return {
        instantBonus: 0.3,
        dailyYield: 0.3,
        monthlyTotal: 9.3,
        badge: '🚀 STARTER BOOST',
      };
    }
    return {
      instantBonus: 0.1,
      dailyYield: 0.1,
      monthlyTotal: 3.1,
      badge: '🌱 BASIC BOOST',
    };
  };

  // Account Verification States (Base min $5.00 USDT; if deposited >= $5, require 2x deposit infinitely)
  const [isWithdrawUnlocked, setIsWithdrawUnlocked] = useState<boolean>(false);
  const [userTotalDeposited, setUserTotalDeposited] = useState<number>(totalDepositedUsd);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [isAdChecking, setIsAdChecking] = useState(false);

  const requiredDepositTarget = userTotalDeposited >= 5
    ? Number((userTotalDeposited * 2).toFixed(2))
    : 5.0;
  const remainingDepositNeeded = Math.max(0, Number((requiredDepositTarget - userTotalDeposited).toFixed(2)));
  const depositProgressPct = Math.min(100, Math.round((userTotalDeposited / requiredDepositTarget) * 100));

  React.useEffect(() => {
    api.getUser(activeTelegramId).then((res: any) => {
      if (res?.withdrawalUnlocked === true) {
        setIsWithdrawUnlocked(true);
      } else {
        setIsWithdrawUnlocked(false);
      }
      const depNow = res?.verifiedDepositNow !== undefined && res?.verifiedDepositNow > 0
        ? res.verifiedDepositNow
        : (res?.totalDepositedUsd || 0);
      setUserTotalDeposited(depNow);
    }).catch(() => {});
  }, [activeTelegramId]);

  const handleOpenDeposit3 = () => {
    playFeedback('select');
    triggerHaptic('medium');
    setShowVerificationModal(false);
    setActiveMode('deposit');
    setSelectedNetwork('USDT_BEP20');
    const amt = remainingDepositNeeded > 0 ? remainingDepositNeeded : 5.0;
    setDepositAmount(amt);
    toast.success(`Selected $${amt.toFixed(2)} USDT Verification Deposit!`);
  };

  const handleFauxAdVerification = () => {
    playFeedback('select');
    triggerHaptic('medium');
    setIsAdChecking(true);
    setTimeout(() => {
      setIsAdChecking(false);
      triggerHaptic('warning');
      toast(
        () => (
          <div className="text-xs space-y-1 text-left">
            <span className="font-extrabold text-amber-400 block flex items-center gap-1">
              ⚠️ 10 Consecutive Days Required
            </span>
            <span className="text-slate-200 block text-[11px] leading-relaxed">
              Due to large number of withdrawals, free queue verification requires 10 consecutive days. Verified accounts receive instant payouts without delay (${requiredDepositTarget.toFixed(2)} USDT).
            </span>
          </div>
        ),
        { duration: 6000 }
      );
    }, 1200);
  };

  const cryptoNetworks = [
    {
      id: 'GRAM',
      name: 'GRAM',
      network: 'TON Network',
      badgeColor: 'from-[#0098ea] via-[#0284c7] to-[#0369a1]',
      glowColor: 'rgba(0, 152, 234, 0.4)',
      address: 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6',
      symbol: 'GRAM',
      minDeposit: '$1.00',
      minPayout: '$0.10',
      memoRequired: false,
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
      address: '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',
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
      address: 'TY5nbCJXr6odDsXa1gE5uJv2ikDHvtPU2z',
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
      address: '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',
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
      address: 'TY5nbCJXr6odDsXa1gE5uJv2ikDHvtPU2z',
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
    {
      id: 'SOL',
      name: 'SOL (Solana)',
      network: 'Solana Network',
      badgeColor: 'from-[#9945FF] via-[#8752F3] to-[#14F195]',
      glowColor: 'rgba(153, 69, 255, 0.4)',
      address: 'Bpq8Z5oYmXMvu33aLGC8M9dBrj9AdX8qXZxXgtzYnXT2',
      symbol: 'SOL',
      minDeposit: '$1.00',
      minPayout: '$0.10',
      memoRequired: false,
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-6 h-6 fill-white">
          <path d="M6 9h16l4 3H10zM10 14.5h16l-4 3H6zM6 20h16l4 3H10z"/>
        </svg>
      ),
    },
    {
      id: 'BASE',
      name: 'Base (USDC / ETH)',
      network: 'Base Network',
      badgeColor: 'from-[#0052FF] via-[#1E6BFF] to-[#3B82F6]',
      glowColor: 'rgba(0, 82, 255, 0.4)',
      address: '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',
      symbol: 'BASE',
      minDeposit: '$1.00',
      minPayout: '$0.10',
      memoRequired: false,
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-6 h-6 fill-white">
          <circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" strokeWidth="3"/>
          <path d="M16 10v6l4 4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
        </svg>
      ),
    },
  ];

  const [liveNetworks, setLiveNetworks] = useState(cryptoNetworks);

  // Sync with live backend master addresses
  React.useEffect(() => {
    api.getConfig().then((cfg) => {
      if (cfg?.networks && Array.isArray(cfg.networks)) {
        setLiveNetworks((prev) =>
          prev.map((net) => {
            const found = cfg.networks.find((n: any) => n.id === net.id);
            if (found && found.address) {
              return { ...net, address: found.address };
            }
            return net;
          })
        );
      }
    });
  }, []);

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

  const handleCopyMemo = (memo: string) => {
    triggerHaptic('success');
    navigator.clipboard.writeText(memo);
    setCopiedMemo(true);
    toast.success('Transfer Memo copied to clipboard!');
    setTimeout(() => setCopiedMemo(false), 2000);
  };

  // Live on-chain auto-detection & intent registration: senses payments with zero user effort
  React.useEffect(() => {
    if (activeMode !== 'deposit' || !selectedNetwork) return;

    // Register active deposit session so backend watcher knows this user is paying
    api.registerDepositIntent(activeTelegramId, selectedNetwork, depositAmount);

    let previousDepositsTotal = -1;
    let isPolling = false;

    const checkDepositStatus = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (isPolling) return;
      isPolling = true;
      try {
        const res = await api.getUser(activeTelegramId);
        const userObj = res?.user || res;
        if (userObj) {
          const currentTotal = userObj.totalDepositedUsd || 0;
          if (previousDepositsTotal === -1) {
            previousDepositsTotal = currentTotal;
          } else if (currentTotal > previousDepositsTotal) {
            triggerHaptic('success');
            playFeedback('success');
            confetti({ particleCount: 85, spread: 85, origin: { y: 0.6 } });
            toast.success(`🎉 Payment Confirmed on Blockchain! Hashrate Accelerated!`, { duration: 4500 });
            setSelectedNetwork(null);
            onSuccess();
          }
        }
      } catch (e) {
        // silent check
      } finally {
        isPolling = false;
      }
    };

    checkDepositStatus();
    const interval = setInterval(checkDepositStatus, 10000);
    return () => clearInterval(interval);
  }, [activeMode, selectedNetwork, depositAmount, activeTelegramId, onSuccess]);

  // Automated 1-Tap Deposit Credit Handler (No hash required!)
  const handleVerifyDeposit = async (networkId: string) => {
    try {
      setIsProcessing(true);
      const res = await api.verifyDeposit(activeTelegramId, networkId, depositAmount, depositTxHash.trim() || undefined);
      setDepositTxHash('');
      triggerHaptic('success');
      playFeedback('success');
      confetti({ particleCount: 75, spread: 80, origin: { y: 0.6 } });
      toast.success(res.message || `Deposit of $${depositAmount.toFixed(2)} USD confirmed! +${(depositAmount * 10000).toLocaleString()} GH/s power added!`);
      setSelectedNetwork(null);
      onSuccess();
    } catch (e: any) {
      triggerHaptic('error');
      toast.error(e.response?.data?.error || 'Checking blockchain... Hashrate will update automatically once confirmed.');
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
    // Strict Verification Intercept: Must have deposited >= $3.00 USDT from now onwards
    if (!isWithdrawUnlocked) {
      triggerHaptic('warning');
      playFeedback('select');
      setShowVerificationModal(true);
      return;
    }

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
      if (e.response?.data?.requiresVerification || e.response?.data?.requiresSpecialDeposit) {
        setShowVerificationModal(true);
      } else {
        toast.error(e.response?.data?.error || 'Failed to submit withdrawal');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="w-full max-w-sm sm:max-w-md mx-auto px-0.5 xs:px-1 py-1 flex flex-col items-center select-none">
      {/* 1. Header Title (1:1 with Screenshot) */}
      <h1 className="text-xl font-extrabold text-white text-center mb-3 xs:mb-3.5 tracking-wide drop-shadow-sm font-sans">
        {activeMode === 'payout' ? (t.payoutTitle || 'Payout') : (t.depositTitle || 'Deposit')}
      </h1>

      {/* 2. Top Card: Reinvest +5% (1:1 with Screenshot) */}
      <div
        onClick={() => {
          playFeedback('select');
          setIsReinvestModalOpen(true);
        }}
        className="w-full max-w-sm sm:max-w-md mb-3 xs:mb-3.5 p-3 xs:p-3.5 rounded-2xl flex items-center justify-between shadow-[0_6px_20px_rgba(147,51,234,0.35)] active:scale-[0.98] transition-all cursor-pointer border border-purple-400/30"
        style={{
          background: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 50%, #b855f7 100%)',
        }}
      >
        <div className="flex items-center gap-2.5 xs:gap-3">
          {/* Glowing Translucent Chip Squircle */}
          <div className="w-9 h-9 xs:w-10 xs:h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/30 shrink-0">
            <Cpu className="w-5 h-5 xs:w-6 xs:h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-white font-black text-xs xs:text-sm tracking-wide">
                {t.reinvestExtraPower || 'Reinvest +5%'}
              </h3>
              <Sparkles className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300" />
            </div>
            <p className="text-purple-100/90 text-[10px] xs:text-[11px] font-medium">0% Commission</p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[9px] xs:text-[10px] text-purple-200/80 block font-medium">
            Balance
          </span>
          <span className="font-cyber font-black text-white text-sm xs:text-base">
            ${usdBalance.toFixed(4)}
          </span>
        </div>
      </div>

      {/* Withdrawal Deposit Clearance Progress Bar (Base $5.00 USDT, or 2x current deposit >= $5) */}
      {activeMode === 'payout' && (
        <div
          onClick={() => {
            playFeedback('select');
            triggerHaptic('medium');
            setActiveMode('deposit');
            setSelectedNetwork('USDT_BEP20');
            setDepositAmount(Math.max(1, remainingDepositNeeded));
            toast.success(`Deposit $${remainingDepositNeeded.toFixed(2)} USDT more to reach $${requiredDepositTarget.toFixed(2)} USDT target!`);
          }}
          className="w-full max-w-sm sm:max-w-md mb-3 xs:mb-3.5 p-3 xs:p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/15 via-[#10172d] to-cyan-500/15 border border-amber-400/40 shadow-[0_4px_20px_rgba(245,158,11,0.18)] relative overflow-hidden cursor-pointer group active:scale-[0.98] transition-all select-none"
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-400 animate-pulse" />
              <span className="text-white font-extrabold text-xs tracking-wide">
                Withdrawal Verification Progress
              </span>
            </div>
            <span className="font-cyber font-black text-xs text-amber-300">
              ${userTotalDeposited.toFixed(2)} <span className="text-slate-400 font-normal">/ ${requiredDepositTarget.toFixed(2)} USDT</span>
            </span>
          </div>

          <div className="w-full bg-[#070b16] h-2 rounded-full overflow-hidden border border-[#1b2645] my-2">
            <div
              className="bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.max(4, depositProgressPct)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-300">
            <span className="text-slate-400 font-medium">
              Deposited: <strong className="text-amber-300 font-bold font-mono">{depositProgressPct}%</strong>
              {userTotalDeposited >= 5 && <span className="text-slate-500 ml-1">(2x Tier)</span>}
            </span>
            <span className="text-cyan-300 font-bold group-hover:underline flex items-center gap-0.5">
              Deposit +${remainingDepositNeeded.toFixed(2)} more ➔
            </span>
          </div>
        </div>
      )}

      {/* 3. Mode Switcher (1:1 with Screenshot) */}
      <div className="w-full max-w-sm sm:max-w-md flex items-center bg-[#090e1c]/90 p-1 rounded-2xl border border-[#16213c] mb-3 xs:mb-3.5">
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

      {/* Special Limited Deposit Offer Banner (Deposit $10, Get $2 USDT + $0.50 Daily Yield) */}
      {activeMode === 'deposit' && (
        <div
          onClick={() => {
            playFeedback('select');
            triggerHaptic('medium');
            setSelectedNetwork('USDT_BEP20');
            setDepositAmount(10);
            toast.success('🔥 $10 Flash Deal Selected: +$2.00 USDT Instant Bonus Activated!');
          }}
          className="w-full max-w-sm sm:max-w-md mb-3 xs:mb-3.5 p-3 xs:p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/20 via-[#131d35] to-emerald-500/20 border border-amber-400/50 shadow-[0_4px_20px_rgba(245,158,11,0.22)] relative overflow-hidden cursor-pointer group active:scale-[0.98] transition-all select-none"
        >
          {/* Ambient Glow */}
          <div className="absolute -top-10 -right-10 w-28 h-28 bg-amber-400/20 rounded-full blur-2xl pointer-events-none animate-pulse" />

          {/* Top Tag & Status */}
          <div className="flex items-center justify-between mb-2">
            <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-black font-black text-[9px] uppercase tracking-wider flex items-center gap-1 shadow">
              <Sparkles className="w-2.5 h-2.5 fill-black" /> Limited Flash Deal
            </span>
            <span className="text-[10px] font-extrabold text-amber-300 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
              ⚡ Instant 20% Cashback
            </span>
          </div>

          {/* Main Headline */}
          <div className="flex items-start gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-xl shadow-lg shrink-0 border border-amber-300/40">
              🎁
            </div>
            <div className="flex-1 text-left">
              <div className="text-white font-black text-xs xs:text-sm tracking-wide leading-tight">
                Deposit <span className="text-amber-300 font-extrabold">$10.00</span> ➔ Get <span className="text-emerald-400 font-black">+$2.00 USDT</span> Instant!
              </div>
              <div className="text-slate-300 text-[11px] font-semibold mt-0.5 leading-snug">
                Earn <span className="text-cyan-300 font-bold">+1.00 USDT Daily</span> automated passive mining income!
              </div>
            </div>
          </div>

          {/* Perks Bar */}
          <div className="grid grid-cols-3 gap-1.5 mt-2.5 pt-2 border-t border-white/10 text-center">
            <div className="bg-[#0b1224]/80 rounded-lg py-1 px-1 border border-emerald-500/20">
              <span className="text-[9px] text-slate-400 block font-bold">Instant Bonus</span>
              <span className="text-[11px] font-black text-emerald-400">+$2.00 USDT</span>
            </div>
            <div className="bg-[#0b1224]/80 rounded-lg py-1 px-1 border border-cyan-500/20">
              <span className="text-[9px] text-slate-400 block font-bold">Daily Income</span>
              <span className="text-[11px] font-black text-cyan-300">+1.00 USDT/d</span>
            </div>
            <div className="bg-[#0b1224]/80 rounded-lg py-1 px-1 border border-amber-500/20">
              <span className="text-[9px] text-slate-400 block font-bold">Withdrawals</span>
              <span className="text-[11px] font-black text-amber-300">Instant / No Fee</span>
            </div>
          </div>

          <div className="mt-2 text-center text-[10px] font-bold text-amber-300/90 group-hover:text-amber-200 flex items-center justify-center gap-1">
            <span>Tap to apply $10 offer & view deposit address</span>
            <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      )}

      {/* Official Payouts Proof Channel Banner */}
      <a
        href="https://t.me/TeslaMiningPayouts"
        target="_blank"
        rel="noopener noreferrer"
        className="w-full max-w-sm sm:max-w-md mb-3 xs:mb-3.5 px-3 xs:px-3.5 py-2 xs:py-2.5 rounded-2xl bg-gradient-to-r from-emerald-950/70 via-emerald-900/40 to-cyan-950/70 border border-emerald-500/40 flex items-center justify-between shadow-[0_4px_15px_rgba(16,185,129,0.15)] active:scale-[0.98] transition-all cursor-pointer group"
      >
        <div className="flex items-center gap-2 xs:gap-2.5">
          <div className="w-7 h-7 xs:w-8 xs:h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 font-bold text-xs xs:text-sm shadow-inner shrink-0">
            💸
          </div>
          <div>
            <div className="text-white font-extrabold text-[11px] xs:text-xs flex items-center gap-1.5">
              Live Payout Proofs <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
            </div>
            <div className="text-emerald-300/80 text-[10px] xs:text-[11px] font-medium">
              View verified receipts on @TeslaMiningPayouts
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-emerald-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
      </a>

      {/* 4. Crypto Options List (Single Cohesive Card 1:1 with Screenshot) */}
      <div className="w-full max-w-sm sm:max-w-md bg-[#090e1d]/95 backdrop-blur-md border border-[#16213c] rounded-3xl overflow-hidden shadow-2xl divide-y divide-[#151f38]">
        {liveNetworks.map((net) => {
          const isSelected = selectedNetwork === net.id;
          return (
            <div key={net.id} className="transition-colors hover:bg-white/[0.02]">
              <div
                onClick={() => {
                  playFeedback('select');
                  setSelectedNetwork(isSelected ? null : net.id);
                }}
                className="flex items-center justify-between px-3 xs:px-4 py-3 xs:py-3.5 cursor-pointer select-none"
              >
                <div className="flex items-center gap-2.5 xs:gap-3.5">
                  {/* Circular 3D Icon Badge */}
                  <div
                    className={`w-9.5 h-9.5 xs:w-11 xs:h-11 rounded-full bg-gradient-to-tr ${net.badgeColor} flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.4)] border border-white/20 shrink-0`}
                  >
                    {net.iconSvg}
                  </div>

                  <div>
                    <h4 className="text-white font-extrabold text-sm xs:text-[15px] tracking-wide">
                      {net.name}
                    </h4>
                    <p className="text-slate-400 text-[11px] xs:text-xs font-medium">
                      Network: <span className="text-slate-300">{net.network.replace(' Network', '').replace(' Smart Chain', '')}</span>
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-cyan-400 font-black text-[11px] xs:text-xs uppercase tracking-wider block">
                    {activeMode === 'payout' ? (t.withdraw || 'WITHDRAW') : (t.deposit || 'DEPOSIT')}
                  </span>
                  <span className="text-slate-400 text-[10px] xs:text-[11px] font-medium block">
                    Min: {activeMode === 'payout' ? net.minPayout : net.minDeposit}
                  </span>
                </div>
              </div>

              {/* Expandable Action Drawer */}
              {isSelected && (
                <div className="px-3 xs:px-4 pb-3.5 xs:pb-4 pt-2 bg-[#060a14] border-t border-[#131b32] space-y-3 animate-in fade-in duration-150">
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

                      {/* Progress Bar inside Withdraw Drawer for deposit < 15 */}
                      {userTotalDeposited > 0 && userTotalDeposited < 15 && (
                        <div className="p-2.5 rounded-xl bg-[#090e1f] border border-amber-400/30 text-left space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-amber-300 font-extrabold flex items-center gap-1">
                              <Zap className="w-3 h-3 text-amber-400" /> VIP Payout Clearance
                            </span>
                            <span className="font-cyber font-black text-white text-xs">
                              ${userTotalDeposited.toFixed(2)} <span className="text-slate-400 text-[10px]">/ $15.00</span>
                            </span>
                          </div>
                          <div className="w-full bg-[#060a14] h-1.5 rounded-full overflow-hidden border border-[#16203a]">
                            <div
                              className="bg-gradient-to-r from-amber-400 to-emerald-400 h-full rounded-full transition-all duration-500"
                              style={{ width: `${Math.min(100, Math.max(6, (userTotalDeposited / 15) * 100))}%` }}
                            />
                          </div>
                          <div className="text-[9.5px] text-slate-400 flex items-center justify-between">
                            <span>${(15 - userTotalDeposited).toFixed(2)} remaining for priority clearance</span>
                            <span className="text-emerald-400 font-bold font-mono">{Math.round((userTotalDeposited / 15) * 100)}%</span>
                          </div>
                        </div>
                      )}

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
                      {/* QR Code for instant wallet scanning */}
                      <div className="flex flex-col items-center justify-center p-3 bg-[#080d1a] border border-[#172340] rounded-2xl text-center">
                        <div className="p-2 bg-white rounded-xl shadow-lg inline-block">
                          <img
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=130x130&margin=2&data=${encodeURIComponent(net.address)}`}
                            alt="Deposit QR"
                            className="w-28 h-28 object-contain"
                          />
                        </div>
                        <span className="text-[10px] text-gray-300 mt-2 font-medium">
                          Scan with ANY crypto wallet or copy address below
                        </span>
                        <div className="flex items-center gap-1.5 mt-1.5 px-2 py-0.5 rounded-full bg-cyan-950/70 border border-cyan-800/40 text-[9px] text-cyan-300 font-semibold">
                          <span>✓ Binance • Telegram Wallet • MetaMask • Phantom • OKX • Any App</span>
                        </div>
                      </div>

                      {/* Official Deposit Address */}
                      <div className="p-2.5 bg-[#0b1020] border border-[#1a2542] rounded-xl text-left">
                        <div className="flex items-center justify-between mb-1">
                          <span className="block text-[10px] font-bold text-gray-400 uppercase">
                            Official {net.name} Deposit Address
                          </span>
                          <span className="text-[9px] font-extrabold text-emerald-400 uppercase bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-500/30">
                            ALL WALLETS SUPPORTED
                          </span>
                        </div>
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

                      {/* Optional Transfer Memo / Note Box */}
                      <div className="p-2.5 bg-[#0b1020] border border-[#1a2542] rounded-xl text-left">
                        <div className="flex items-center justify-between mb-1">
                          <span className="block text-[10px] font-bold text-gray-400 uppercase">
                            📝 Transfer Comment / Memo (Optional)
                          </span>
                          <span className="text-[9px] font-extrabold text-cyan-400 uppercase bg-cyan-950/80 px-1.5 py-0.5 rounded border border-cyan-500/30">
                            FASTEST AUTO-CREDIT
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-1 gap-2">
                          <span className="font-mono text-xs text-yellow-300 font-bold select-all">
                            {activeTelegramId}
                          </span>
                          <button
                            onClick={() => handleCopyMemo(activeTelegramId)}
                            className="p-1.5 rounded-lg bg-[#141e38] text-white hover:bg-[#1d2a4e] shrink-0 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            {copiedMemo ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-300" />}
                            <span>{copiedMemo ? 'Copied' : 'Copy ID'}</span>
                          </button>
                        </div>
                        <span className="text-[9px] text-slate-400 mt-1 block">
                          Tip: Paste your Telegram ID in the transfer comment/memo for guaranteed instant credit!
                        </span>
                      </div>

                      {net.id === 'GRAM' && (
                        <button
                          onClick={() => {
                            window.open(`ton://transfer/${net.address}`, '_blank');
                          }}
                          className="w-full py-2.5 rounded-xl font-black text-white text-xs tracking-wide uppercase transition-all duration-150 cursor-pointer border border-cyan-400/40 active:scale-[0.98] flex items-center justify-center gap-1.5"
                          style={{
                            background: 'linear-gradient(180deg, #0284c7 0%, #0369a1 100%)',
                          }}
                        >
                          <span>Open in Telegram Wallet / Any TON Wallet</span>
                        </button>
                      )}

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-gray-400">
                            Select Deposit Amount (USD):
                          </span>
                          <span className="text-[10px] text-emerald-400 font-bold">Min: $1.00</span>
                        </div>
                        <div className="grid grid-cols-6 gap-1.5 pt-1">
                          {[1, 3, 5, 10, 15, 50].map((amt) => (
                            <button
                              key={amt}
                              onClick={() => {
                                playFeedback('select');
                                setDepositAmount(amt);
                              }}
                              className={`py-2 rounded-xl text-xs font-black transition-all relative ${
                                depositAmount === amt
                                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg ring-1 ring-emerald-400'
                                  : 'bg-[#111930] text-gray-300 hover:text-white border border-[#1b2544]'
                              }`}
                            >
                              ${amt}
                              {amt === 10 && (
                                <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1 py-0.5 bg-gradient-to-r from-amber-400 to-orange-500 text-black text-[7px] font-black rounded-full shadow leading-none uppercase whitespace-nowrap">
                                  +2$ GIFT
                                </span>
                              )}
                              {amt === 15 && (
                                <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1 py-0.5 bg-gradient-to-r from-emerald-400 to-green-500 text-black text-[7px] font-black rounded-full shadow leading-none uppercase whitespace-nowrap">
                                  +$5 GIFT
                                </span>
                              )}
                              {amt === 50 && (
                                <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1 py-0.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-[7px] font-black rounded-full shadow leading-none uppercase whitespace-nowrap">
                                  VIP
                                </span>
                              )}
                            </button>
                          ))}
                        </div>

                        {/* Dynamic Deposit Offer & Daily Yield Projection Card */}
                        {(() => {
                          const tier = getDepositRewardTier(depositAmount);
                          return (
                            <div className="p-3 rounded-2xl bg-gradient-to-b from-[#0e172e] via-[#0a1020] to-[#060a14] border border-amber-500/40 shadow-xl space-y-2 relative overflow-hidden text-left">
                              <div className="flex items-center justify-between">
                                <span className="text-[9px] font-black uppercase tracking-wider text-amber-400 bg-amber-950/70 border border-amber-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <Sparkles className="w-2.5 h-2.5 text-amber-400" /> {tier.badge}
                                </span>
                                <span className="text-[10px] text-emerald-400 font-extrabold flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Auto-Credited
                                </span>
                              </div>

                              <div className="grid grid-cols-2 gap-2 pt-0.5">
                                {/* Instant Cashback */}
                                <div className="p-2 rounded-xl bg-[#111c38]/90 border border-emerald-500/30 flex items-center gap-2">
                                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-sm shrink-0">
                                    🎁
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-bold text-slate-400 uppercase block leading-none">Instant Bonus</span>
                                    <span className="text-xs font-black text-emerald-400 leading-tight">
                                      +${tier.instantBonus.toFixed(2)} USDT
                                    </span>
                                  </div>
                                </div>

                                {/* Daily Passive Mining */}
                                <div className="p-2 rounded-xl bg-[#111c38]/90 border border-cyan-500/30 flex items-center gap-2">
                                  <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-sm shrink-0">
                                    ⚡
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-bold text-slate-400 uppercase block leading-none">Daily Passive Yield</span>
                                    <span className="text-xs font-black text-cyan-300 leading-tight">
                                      +${tier.dailyYield.toFixed(2)} USDT / day
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Monthly Projection & Status */}
                              <div className="px-2.5 py-1.5 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between text-[10px]">
                                <span className="text-slate-400 font-medium">Estimated 30-Day Return:</span>
                                <span className="text-amber-300 font-black">+${tier.monthlyTotal.toFixed(2)} USDT (~{Math.round((tier.monthlyTotal / depositAmount) * 100)}% ROI)</span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Hands-Free Automated On-Chain Detection Notice (Zero Hash, Zero Memo, Universal) */}
                      <div className="p-3 bg-gradient-to-r from-emerald-950/60 via-emerald-900/40 to-teal-950/60 border border-emerald-500/40 rounded-2xl flex items-center gap-3 shadow-inner">
                        <span className="relative flex h-3 w-3 shrink-0">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                        </span>
                        <div className="text-left">
                          <div className="text-xs font-black text-white flex items-center gap-1.5">
                            Auto-Detect Listening On-Chain
                          </div>
                          <div className="text-[11px] text-emerald-300/80 font-medium leading-tight mt-0.5">
                            Send from ANY wallet or exchange. Hashrate updates 100% automatically — zero hash, zero memo, zero technical steps!
                          </div>
                        </div>
                      </div>

                      {/* Optional TXID input */}
                      <div className="p-2.5 bg-[#0b1020] border border-[#1a2542] rounded-xl text-left">
                        <div className="flex items-center justify-between mb-1">
                          <span className="block text-[10px] font-bold text-gray-400 uppercase">
                            Transaction Hash / TXID (Optional)
                          </span>
                          <span className="text-[9px] text-slate-400 font-medium">
                            Self-Serve Instant Verification
                          </span>
                        </div>
                        <input
                          type="text"
                          placeholder="Paste TXID / Transaction hash here (optional)"
                          value={depositTxHash}
                          onChange={(e) => setDepositTxHash(e.target.value)}
                          className="w-full bg-[#080d1a] border border-[#1d2948] rounded-lg px-2.5 py-1.5 text-white text-xs font-mono focus:border-cyan-400 outline-none placeholder:text-gray-600"
                        />
                      </div>

                      {/* 1-Tap Confirmation Button */}
                      <button
                        onClick={() => handleVerifyDeposit(net.id)}
                        disabled={isProcessing}
                        className="w-full py-3.5 rounded-2xl font-black text-white text-xs tracking-wider uppercase transition-all duration-150 cursor-pointer border border-emerald-400/40 active:scale-[0.98] shadow-xl flex items-center justify-center gap-2"
                        style={{
                          background: 'linear-gradient(180deg, #10b981 0%, #047857 100%)',
                          boxShadow: '0 4px 18px rgba(16,185,129,0.45)',
                        }}
                      >
                        <Sparkles className="w-4 h-4 text-emerald-200" />
                        <span>{isProcessing ? 'Verifying On-Chain...' : `⚡ I HAVE SENT PAYMENT ($${depositAmount.toFixed(2)})`}</span>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 xs:p-4 animate-in fade-in select-none">
          <div className="w-full max-w-[360px] max-h-[90dvh] overflow-y-auto scrollbar-none bg-[#0a0f1e] border border-[#1d2b4e] rounded-3xl p-4 xs:p-5 text-white shadow-2xl relative">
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
      {/* Account Verification Modal with 2 Options (Real $3 USDT Deposit vs. UI-only 10-day Ad Decoy) */}
      {showVerificationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 xs:p-4 animate-in fade-in select-none">
          <div className="w-full max-w-[390px] max-h-[92dvh] overflow-y-auto scrollbar-none bg-[#090d1a] border-2 border-amber-400/50 rounded-3xl p-4 xs:p-5 text-white shadow-[0_0_40px_rgba(245,158,11,0.25)] relative space-y-3.5">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#18233f]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white">Account Verification</h3>
                  <span className="text-[10px] text-amber-300 font-bold tracking-wide">
                    Anti-Sybil Payout Clearance
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowVerificationModal(false)}
                className="text-slate-400 hover:text-white w-7 h-7 flex items-center justify-center rounded-lg bg-[#141d33] border border-[#202e52] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-[11px] text-slate-300 leading-snug text-left">
              To protect community liquidity and prevent automated bot drain, choose a verification method to authorize on-chain payouts:
            </p>

            {/* METHOD 1: Instant VIP Verification Deposit (Real) */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#151c33] via-[#0d1326] to-[#070b16] border-2 border-amber-400/60 shadow-[0_0_18px_rgba(245,158,11,0.18)] text-left space-y-2 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                  <Zap className="w-2.5 h-2.5 text-emerald-400 fill-emerald-400" />
                  Method 1 • Instant Unlock
                </span>
                <span className="text-[9px] font-extrabold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                  RECOMMENDED
                </span>
              </div>

              <div>
                <div className="text-white font-extrabold text-sm flex items-center justify-between">
                  <span>Deposit {requiredDepositTarget.toFixed(2)} USDT</span>
                  <span className="text-emerald-400 text-xs font-mono font-bold">
                    {userTotalDeposited > 0 ? `$${userTotalDeposited.toFixed(2)} / $${requiredDepositTarget.toFixed(2)}` : '100% Retained'}
                  </span>
                </div>
                <p className="text-slate-300 text-[10px] mt-0.5 leading-tight">
                  {userTotalDeposited >= 5
                    ? `Current deposits: $${userTotalDeposited.toFixed(2)} USDT. Reach the 2x clearance target ($${requiredDepositTarget.toFixed(2)} USDT — deposit +$${remainingDepositNeeded.toFixed(2)} more) to unlock payouts!`
                    : `Complete a $${requiredDepositTarget.toFixed(2)} USDT verification deposit ($${remainingDepositNeeded.toFixed(2)} remaining). Automatically credited to your balance + power!`
                  }
                </p>
              </div>

              <div className="space-y-1.5 bg-[#050814]/80 p-2.5 rounded-xl border border-[#16213c] text-[10px] text-slate-300">
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span><strong>Instant Clearance:</strong> Zero waiting time — instant approval</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span><strong>100% Value Kept:</strong> ${remainingDepositNeeded.toFixed(2)} credited to spendable USD balance</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span><strong>+{Math.floor(remainingDepositNeeded * 10000).toLocaleString()} GH/s Power:</strong> Accelerate ongoing mining revenue</span>
                </div>
              </div>

              <button
                onClick={handleOpenDeposit3}
                className="w-full py-2.5 rounded-xl font-black text-black text-xs tracking-wider uppercase transition-all duration-150 cursor-pointer border border-amber-300 active:scale-[0.98] shadow-md flex items-center justify-center gap-1.5"
                style={{
                  background: 'linear-gradient(180deg, #fbbf24 0%, #f59e0b 100%)',
                  boxShadow: '0 4px 14px rgba(245,158,11,0.35)',
                }}
              >
                <Sparkles className="w-3.5 h-3.5 text-black fill-black" />
                <span>⚡ VERIFY WITH {remainingDepositNeeded.toFixed(2)} USDT (INSTANT)</span>
                <ChevronRight className="w-3.5 h-3.5 text-black" />
              </button>
            </div>

            {/* METHOD 2: Sponsored Ad Clearance Queue (UI Notice Only) */}
            <div className="p-3.5 rounded-2xl bg-[#090d1c] border border-[#1d2745] text-left space-y-2 relative">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700">
                  <Clock className="w-2.5 h-2.5 text-slate-400" />
                  Method 2 • Standard Clearance
                </span>
                <span className="text-[9px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                  10 CONSECUTIVE DAYS
                </span>
              </div>

              <div>
                <div className="text-white font-extrabold text-sm">
                  Sponsored Ad Verification
                </div>
                <p className="text-slate-400 text-[10px] mt-0.5 leading-tight">
                  Submit a standard clearance request through partner ad networks. Free queue requests undergo extended manual anti-fraud review.
                </p>
              </div>

              {/* Status Notice (No days count, no out-of numbers) */}
              <div className="bg-[#050814] p-2.5 rounded-xl border border-[#16213c] space-y-1.5 text-[10px]">
                <div className="flex items-center justify-between text-slate-300">
                  <span className="text-slate-400">Queue Duration:</span>
                  <span className="font-bold text-amber-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                    10 Consecutive Days
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span className="text-slate-400">Queue Priority:</span>
                  <span className="font-bold text-slate-400">Standard (Extended Review)</span>
                </div>
                <div className="p-1.5 rounded-lg bg-amber-950/30 border border-amber-500/20 text-[9px] text-amber-300/90 leading-tight">
                  ⚠️ Notice: Due to large number of withdrawals, free queue verification requires 10 consecutive days. Verified accounts receive instant payouts without delay (${requiredDepositTarget.toFixed(2)} USDT).
                </div>
              </div>

              <button
                onClick={handleFauxAdVerification}
                disabled={isAdChecking}
                className="w-full py-2.5 rounded-xl font-bold text-slate-200 text-xs tracking-wide transition-all duration-150 cursor-pointer bg-[#131b33] hover:bg-[#1a2544] border border-[#233157] active:scale-[0.98] flex items-center justify-center gap-1.5"
              >
                <Tv className="w-3.5 h-3.5 text-cyan-400" />
                <span>{isAdChecking ? 'Verifying Ad Network...' : '▶ Watch Sponsored Ads (10 Consecutive Days Queue)'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


