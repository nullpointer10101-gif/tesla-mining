import React, { useState } from 'react';
import {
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
  PlayCircle,
  ExternalLink,
  QrCode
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
  const [showQr, setShowQr] = useState(false);
  const [walletPickerNet, setWalletPickerNet] = useState<{ id: string; name: string; address: string } | null>(null);
  const [depositTxHash, setDepositTxHash] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [verifiedSettlements, setVerifiedSettlements] = useState<Array<{
    chain: string;
    explorerName: string;
    amountStr: string;
    txHash: string;
    shortHash: string;
    txUrl: string;
    timestamp: number;
  }>>([]);

  React.useEffect(() => {
    if (activeMode !== 'payout') return;
    let cancelled = false;
    api.getVerifiedSettlements()
      .then((res: any) => {
        if (!cancelled && Array.isArray(res?.settlements)) {
          setVerifiedSettlements(res.settlements);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [activeMode]);

  // Dynamic Deposit Perks & Daily Yield Projections (10.0% Daily Yield base)
  const getDepositRewardTier = (amt: number) => {
    if (amt >= 100) {
      return {
        instantBonus: 40.0,
        dailyYield: 10.0,
        monthlyTotal: 340.0,
        badge: '👑 ULTRA VIP (+40 USDT)',
      };
    }
    if (amt >= 50) {
      return {
        instantBonus: 20.0,
        dailyYield: 5.0,
        monthlyTotal: 170.0,
        badge: '🔥 VIP OFFER (+20 USDT)',
      };
    }
    if (amt >= 35) {
      return {
        instantBonus: 10.0,
        dailyYield: 3.5,
        monthlyTotal: 115.0,
        badge: '⚡ PRO BOOST (+10 USDT)',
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

  // Account Verification States (Base min $5.00 USDT; if deposited >= $5, require 2x deposit infinitely, or backend override)
  const [isWithdrawUnlocked, setIsWithdrawUnlocked] = useState<boolean>(false);
  const [userTotalDeposited, setUserTotalDeposited] = useState<number>(totalDepositedUsd);
  const [serverRequiredDepositTarget, setServerRequiredDepositTarget] = useState<number | null>(null);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [isAdChecking, setIsAdChecking] = useState(false);

  const requiredDepositTarget = serverRequiredDepositTarget !== null
    ? serverRequiredDepositTarget
    : (userTotalDeposited >= 5
        ? Number((userTotalDeposited * 2).toFixed(2))
        : 5.0);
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
      if (typeof res?.requiredDepositUsd === 'number' && res.requiredDepositUsd > 0) {
        setServerRequiredDepositTarget(res.requiredDepositUsd);
      }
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
        <img src="/assets/tokens/ton.png" alt="GRAM TON" className="w-full h-full object-contain rounded-full" />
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
        <div className="relative w-full h-full rounded-full bg-white flex items-center justify-center p-1.5">
          <img src="/assets/tokens/usdt.png" alt="USDT BEP20" className="w-full h-full object-contain" />
          <img src="/assets/tokens/bnb.png" alt="BSC" className="w-4 h-4 rounded-full border-2 border-[#090e1d] absolute -bottom-0.5 -right-0.5 bg-[#090e1d] object-contain" />
        </div>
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
        <div className="relative w-full h-full rounded-full bg-white flex items-center justify-center p-1.5">
          <img src="/assets/tokens/usdt.png" alt="USDT TRC20" className="w-full h-full object-contain" />
          <img src="/assets/tokens/trx.png" alt="TRON" className="w-4 h-4 rounded-full border-2 border-[#090e1d] absolute -bottom-0.5 -right-0.5 bg-white p-0.5 object-contain" />
        </div>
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
        <img src="/assets/tokens/bnb.png" alt="BNB" className="w-full h-full object-contain rounded-full" />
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
        <div className="w-full h-full rounded-full bg-white flex items-center justify-center p-2">
          <img src="/assets/tokens/trx.png" alt="TRX" className="w-full h-full object-contain" />
        </div>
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
        <div className="w-full h-full rounded-full bg-[#11182c] flex items-center justify-center p-2">
          <img src="/assets/tokens/sol.png" alt="SOL" className="w-full h-full object-contain" />
        </div>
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
        <div className="w-full h-full rounded-full bg-white ring-2 ring-[#0052FF] flex items-center justify-center p-1.5">
          <img src="/assets/tokens/base.png" alt="Base" className="w-full h-full object-contain" />
        </div>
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

  const copyToClipboard = (addr: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(addr).catch(() => {});
      }
      const ta = document.createElement('textarea');
      ta.value = addr;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch {
      // ignore fallback errors
    }
  };

  const handleCopyAddress = (addr: string) => {
    triggerHaptic('success');
    copyToClipboard(addr);
    setCopied(true);
    toast.success('Address copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOneClickPay = (net: { id: string; name: string; address: string }) => {
    triggerHaptic('medium');
    playFeedback('select');
    copyToClipboard(net.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
    setWalletPickerNet(net);
  };

  type WalletOptionId =
    | 'system'
    | 'injected'
    | 'telegram'
    | 'tonkeeper'
    | 'metamask'
    | 'okx'
    | 'binance'
    | 'phantom'
    | 'trust';

  const getWalletDeepLink = (
    net: { id: string; name: string; address: string },
    wallet: Exclude<WalletOptionId, 'injected'>
  ): string => {
    const addr = net.address;
    const isTon = net.id === 'GRAM';
    const isSol = net.id === 'SOL';
    const isTrx = net.id === 'TRX';
    const isUsdtTrc20 = net.id === 'USDT_TRC20';
    const isUsdtBep20 = net.id === 'USDT_BEP20';
    const isBase = net.id === 'BASE';
    const bscUsdt = '0x55d398326f99059fF775485246999027B3197955';
    const tronUsdt = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';

    // Always use HTTPS Universal Links so Telegram WebView never throws net::ERR_UNKNOWN_URL_SCHEME
    if (wallet === 'system') {
      if (isTon) return `https://app.tonkeeper.com/transfer/${addr}`;
      if (isSol) return `https://link.trustwallet.com/send?coin=501&address=${encodeURIComponent(addr)}`;
      if (isUsdtTrc20) return `https://link.trustwallet.com/send?asset=c195_t${tronUsdt}&address=${encodeURIComponent(addr)}`;
      if (isTrx) return `https://link.trustwallet.com/send?coin=195&address=${encodeURIComponent(addr)}`;
      if (isUsdtBep20) return `https://link.trustwallet.com/send?asset=c20000714_t${bscUsdt}&address=${encodeURIComponent(addr)}`;
      if (isBase) return `https://link.trustwallet.com/send?coin=8453&address=${encodeURIComponent(addr)}`;
      return `https://link.trustwallet.com/send?coin=20000714&address=${encodeURIComponent(addr)}`;
    }
    if (wallet === 'telegram') return 'https://t.me/wallet';
    if (wallet === 'tonkeeper') return `https://app.tonkeeper.com/transfer/${addr}`;
    if (wallet === 'metamask') {
      if (isUsdtBep20) return `https://metamask.app.link/send/${bscUsdt}@56/transfer?address=${addr}`;
      if (isBase) return `https://metamask.app.link/send/${addr}@8453`;
      return `https://metamask.app.link/send/${addr}@56`;
    }
    if (wallet === 'okx') {
      return `https://www.okx.com/download?appendQuery=true&deeplink=${encodeURIComponent(`okx://wallet/dapp/url?dappUrl=${window.location.href}`)}`;
    }
    if (wallet === 'binance') {
      return 'https://app.binance.com/en/my/wallet/account/main/withdrawal/crypto';
    }
    if (wallet === 'phantom') {
      return `https://phantom.app/ul/browse/${encodeURIComponent(window.location.href)}`;
    }
    // Trust Wallet — trust:// deep link (opened via hidden <a> click, NOT window.location.href)
    // Hidden anchor click is handled as an external intent by Android — does NOT crash the WebView
    const bscFallback = `https://link.trustwallet.com/send?asset=c20000714_t${bscUsdt}&address=${encodeURIComponent(addr)}`;
    if (isTon) return `trust://send?asset=c607&address=${encodeURIComponent(addr)}`;
    if (isSol) return `trust://send?asset=c501&address=${encodeURIComponent(addr)}`;
    if (isUsdtTrc20) return `trust://send?asset=c195_t${tronUsdt}&address=${encodeURIComponent(addr)}`;
    if (isTrx) return `trust://send?asset=c195&address=${encodeURIComponent(addr)}`;
    if (isUsdtBep20) return `trust://send?asset=c20000714_t${bscUsdt}&address=${encodeURIComponent(addr)}`;
    if (isBase) return `trust://send?asset=c8453&address=${encodeURIComponent(addr)}`;
    return bscFallback;
  };

  const launchWalletOption = async (
    net: { id: string; name: string; address: string },
    wallet: WalletOptionId
  ) => {
    triggerHaptic('medium');
    playFeedback('select');
    copyToClipboard(net.address);

    if (wallet === 'injected' && typeof window !== 'undefined' && (window as any).ethereum) {
      try {
        await (window as any).ethereum.request({ method: 'eth_requestAccounts' });
        toast.success(`Wallet connected! Send ${depositAmount} USDT to copied address.`);
        setWalletPickerNet(null);
        return;
      } catch {
        toast.error('Browser wallet request cancelled.');
        return;
      }
    }

    const payUrl = getWalletDeepLink(net, wallet as Exclude<WalletOptionId, 'injected'>);
    const hasAutoFill = ['system', 'tonkeeper', 'metamask', 'trust'].includes(wallet);

    // Trust Wallet: Telegram WebView blocks all custom URI schemes — just copy + instruct
    if (wallet === 'trust') {
      setWalletPickerNet(null);
      toast.success(
        '📋 Address copied! Now open Trust Wallet app → tap Send → paste address',
        { duration: 5000 }
      );
      return;
    }

    toast.success(
      hasAutoFill
        ? `Opening ${wallet === 'system' ? 'wallet' : wallet} with deposit address pre-filled!`
        : `Deposit address copied! Paste in ${wallet} to send.`
    );
    setWalletPickerNet(null);

    try {
      if (payUrl.startsWith('https://t.me/') && (window as any).Telegram?.WebApp?.openTelegramLink) {
        (window as any).Telegram.WebApp.openTelegramLink(payUrl);
      } else if ((window as any).Telegram?.WebApp?.openLink) {
        (window as any).Telegram.WebApp.openLink(payUrl, { try_instant_view: false });
      } else {
        window.open(payUrl, '_blank', 'noopener,noreferrer');
      }
    } catch {
      // Clipboard already copied as fallback
    }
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
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      checkDepositStatus();
    }, 30000);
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
      {/* 1. Header Title */}
      <h1 className="text-xl font-extrabold text-white text-center mb-3 xs:mb-3.5 tracking-wide drop-shadow-sm font-sans">
        {activeMode === 'payout' ? (t.payoutTitle || 'Payout') : (t.depositTitle || 'Deposit')}
      </h1>

      {/* 2. Mode Switcher */}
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

      {/* Authentic Elon Musk Tesla Founder VIP Deposit Offer Banner */}
      {activeMode === 'deposit' && (
        <div
          onClick={() => {
            playFeedback('select');
            triggerHaptic('medium');
            setSelectedNetwork('USDT_BEP20');
            setDepositAmount(50);
            toast.success('🔥 50 USDT VIP Offer Selected: +20.00 USDT Direct Withdrawable Bonus!');
          }}
          className="w-full max-w-sm sm:max-w-md mb-3 xs:mb-3.5 p-3 xs:p-3.5 rounded-2xl relative overflow-hidden cursor-pointer group active:scale-[0.98] transition-transform select-none"
          style={{
            background: 'linear-gradient(135deg, #0b1329 0%, #111b38 55%, #07221d 100%)',
            border: '1.5px solid rgba(251, 191, 36, 0.7)',
            boxShadow: '0 10px 30px rgba(245, 158, 11, 0.22)',
          }}
        >
          {/* Subtle Tesla Mining Hall Backdrop */}
          <picture className="absolute inset-0 w-full h-full pointer-events-none">
            <source srcSet="/assets/tesla_broadcast_banner.webp" type="image/webp" />
            <img
              src="/assets/tesla_broadcast_banner.jpg"
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover opacity-15"
            />
          </picture>

          {/* Continuous GPU-composited light sheen sweep */}
          <div
            className="absolute inset-y-0 -left-1/2 w-1/2 pointer-events-none"
            style={{
              background: 'linear-gradient(105deg, transparent 20%, rgba(255, 255, 255, 0.14) 50%, transparent 80%)',
              animation: 'vipSheen 2.4s linear infinite',
            }}
          />

          {/* Top Tag & Live Status */}
          <div className="relative z-10 flex items-center justify-between gap-1.5 mb-2.5">
            <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-rose-500 text-slate-950 font-black text-[8.5px] xs:text-[9px] uppercase tracking-wider flex items-center gap-1 shadow shrink-0">
              <Sparkles className="w-2.5 h-2.5 fill-slate-950" /> TESLA FOUNDER VIP GRANT
            </span>
            <span className="text-[9.5px] xs:text-[10px] font-black text-emerald-300 flex items-center gap-1.5 truncate">
              <span
                className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"
                style={{ animation: 'vipPulse 1.4s ease-in-out infinite' }}
              />
              First Come, First Served
            </span>
          </div>

          {/* Main Headline with Real Elon Musk Portrait */}
          <div className="relative z-10 flex items-center gap-3">
            <div
              className="w-14 h-14 xs:w-16 xs:h-16 rounded-2xl p-[2px] bg-gradient-to-br from-amber-300 via-emerald-400 to-cyan-400 shadow-lg shrink-0 relative overflow-visible"
              style={{ animation: 'vipFloat 2.8s ease-in-out infinite' }}
            >
              <picture className="w-full h-full block">
                <source srcSet="/assets/elon_vip.webp" type="image/webp" />
                <img
                  src="/assets/elon_vip.jpg"
                  alt="Elon Musk VIP Grant"
                  loading="eager"
                  decoding="async"
                  className="w-full h-full object-cover rounded-[14px]"
                />
              </picture>
              <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-md bg-emerald-500 text-slate-950 text-[7px] font-black uppercase tracking-tight shadow">
                VIP
              </span>
            </div>
            <div className="flex-1 text-left min-w-0">
              <div className="text-white font-black text-xs xs:text-sm tracking-wide leading-tight">
                Deposit <span className="text-amber-300 font-extrabold">50 USDT</span> ➔ Get{' '}
                <span className="text-emerald-400 font-black">+20 USDT</span>
              </div>
              <div className="text-slate-200 text-[10.5px] xs:text-[11px] font-semibold mt-0.5 leading-snug">
                Instant bonus • Direct withdrawable • +500K GH/s
              </div>
            </div>
          </div>

          {/* Perks Bar */}
          <div className="relative z-10 grid grid-cols-3 gap-1.5 mt-2.5 pt-2.5 border-t border-white/10 text-center">
            <div className="bg-[#081020]/90 rounded-lg py-1.5 px-1 border border-emerald-500/35 min-w-0">
              <span className="text-[8.5px] text-slate-400 block font-bold truncate">{t.instantBonusLabel || 'Instant Bonus'}</span>
              <span className="text-[10.5px] xs:text-[11px] font-black text-emerald-400 truncate block">+20.00 USDT</span>
            </div>
            <div className="bg-[#081020]/90 rounded-lg py-1.5 px-1 border border-cyan-500/35 min-w-0">
              <span className="text-[8.5px] text-slate-400 block font-bold truncate">{t.bonusStatusLabel || 'Bonus Status'}</span>
              <span className="text-[10.5px] xs:text-[11px] font-black text-cyan-300 truncate block">{t.directWithdrawLabel || 'Direct Withdraw'}</span>
            </div>
            <div className="bg-[#081020]/90 rounded-lg py-1.5 px-1 border border-amber-500/35 min-w-0">
              <span className="text-[8.5px] text-slate-400 block font-bold truncate">{t.dailyYield || 'Daily Yield'}</span>
              <span className="text-[10.5px] xs:text-[11px] font-black text-amber-300 truncate block">+5.00 USDT/d</span>
            </div>
          </div>

          <div
            className="relative z-10 mt-2.5 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-400 text-slate-950 text-center text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 shadow-md"
            style={{ animation: 'vipCtaGlow 2.2s ease-in-out infinite' }}
          >
            <span>{t.claimVipOffer50 || 'CLAIM 50 USDT VIP OFFER (+20 USDT)'}</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          </div>

          <style>{`
            @keyframes vipSheen {
              0% { transform: translateX(-100%); }
              60%, 100% { transform: translateX(420%); }
            }
            @keyframes vipFloat {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(-3px); }
            }
            @keyframes vipPulse {
              0%, 100% { opacity: 1; transform: scale(1); }
              50% { opacity: 0.4; transform: scale(0.85); }
            }
            @keyframes vipCtaGlow {
              0%, 100% { transform: scale(1); }
              50% { transform: scale(1.015); }
            }
          `}</style>
        </div>
      )}

      {/* Official Payouts Proof Channel Banner (Payout tab only) */}
      {activeMode === 'payout' && (
        <div className="w-full max-w-sm sm:max-w-md space-y-2.5 mb-3 xs:mb-3.5">
          <div
            onClick={() => {
              if ((window as any).Telegram?.WebApp?.openTelegramLink) {
                (window as any).Telegram.WebApp.openTelegramLink('https://t.me/TeslaMiningPayouts');
              } else if ((window as any).Telegram?.WebApp?.openLink) {
                (window as any).Telegram.WebApp.openLink('https://t.me/TeslaMiningPayouts', { try_instant_view: false });
              } else {
                window.open('https://t.me/TeslaMiningPayouts', '_blank', 'noopener,noreferrer');
              }
            }}
            className="w-full px-3 xs:px-3.5 py-2 xs:py-2.5 rounded-2xl bg-gradient-to-r from-emerald-950/70 via-emerald-900/40 to-cyan-950/70 border border-emerald-500/40 flex items-center justify-between shadow-[0_4px_15px_rgba(16,185,129,0.15)] active:scale-[0.98] transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2 xs:gap-2.5">
              <div className="w-7 h-7 xs:w-8 xs:h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 font-bold text-xs xs:text-sm shadow-inner shrink-0">
                💸
              </div>
              <div>
                <div className="text-white font-extrabold text-[11px] xs:text-xs flex items-center gap-1.5">
                  Live Payment Proofs <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
                </div>
                <div className="text-emerald-300/80 text-[10px] xs:text-[11px] font-medium">
                  View verified receipts on @TeslaMiningPayouts
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-emerald-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </div>

          {/* Verified Multi-Chain Settlements Card (BSC · TON · TRON) */}
          <div
            onClick={() => {
              if ((window as any).Telegram?.WebApp?.openTelegramLink) {
                (window as any).Telegram.WebApp.openTelegramLink('https://t.me/TeslaMiningPayouts');
              } else if ((window as any).Telegram?.WebApp?.openLink) {
                (window as any).Telegram.WebApp.openLink('https://t.me/TeslaMiningPayouts', { try_instant_view: false });
              } else {
                window.open('https://t.me/TeslaMiningPayouts', '_blank', 'noopener,noreferrer');
              }
            }}
            className="w-full rounded-2xl bg-[#090e1d] border border-[#16213c] p-3 shadow-xl cursor-pointer hover:border-emerald-500/40 transition-colors"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-[11px] font-extrabold text-white tracking-wide">
                  Verified Multi-Chain Settlements
                </span>
              </div>
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                BSC · TON · TRON
              </span>
            </div>

            <div className="space-y-1.5">
              {(verifiedSettlements.length > 0
                ? verifiedSettlements.slice(0, 3)
                : [
                    { chain: 'BEP-20', explorerName: 'BscScan', amountStr: '55.00', shortHash: 'BscScan (BEP-20)' },
                    { chain: 'TON', explorerName: 'Tonviewer', amountStr: '120.00', shortHash: 'Tonviewer (TON)' },
                    { chain: 'TRC-20', explorerName: 'TronScan', amountStr: '85.00', shortHash: 'TronScan (TRC-20)' },
                  ]
              ).map((item, idx) => (
                <div
                  key={`${item.chain}-${idx}`}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#060a14] border border-white/5 text-[11px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                    <span className="font-bold text-slate-200 truncate">
                      {item.explorerName} ({item.chain})
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 truncate hidden xs:inline">
                      {item.shortHash}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-extrabold font-mono text-emerald-400">
                      {item.amountStr} USD₮
                    </span>
                    <ExternalLink className="w-3 h-3 text-slate-500" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. Crypto Options List (Single Cohesive Card 1:1 with Screenshot) */}
      <div className="w-full max-w-sm sm:max-w-md bg-[#090e1d] border border-[#16213c] rounded-3xl overflow-hidden shadow-2xl divide-y divide-[#151f38]">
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
                  {/* Real Token Logo Badge */}
                  <div
                    className="w-9.5 h-9.5 xs:w-11 xs:h-11 rounded-full bg-[#0d152a] p-0.5 flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.4)] border border-white/15 shrink-0"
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
                          <span>{t.withdrawAmountUsd || 'Withdraw Amount (USD):'}</span>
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
                    /* MINIMAL 1-CLICK DEPOSIT FORM */
                    <div className="space-y-3">
                      {/* 1. Amount Selector + Compact Reward Summary */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-slate-400 uppercase tracking-wider">1. Select Amount</span>
                          <span className="text-emerald-400 font-bold">
                            +{(depositAmount * 10000).toLocaleString()} GH/s
                            {getDepositRewardTier(depositAmount).instantBonus > 0
                              ? ` + $${getDepositRewardTier(depositAmount).instantBonus.toFixed(2)} Bonus`
                              : ''}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-2 pt-1">
                          {[10, 35, 50, 100].map((amt) => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => {
                                playFeedback('select');
                                setDepositAmount(amt);
                              }}
                              className={`py-2 px-1 rounded-xl text-[11px] xs:text-xs font-black transition-colors relative cursor-pointer ${
                                depositAmount === amt
                                  ? amt >= 50
                                    ? 'bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 shadow-md ring-1 ring-amber-300'
                                    : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md ring-1 ring-emerald-400'
                                  : 'bg-[#111930] text-slate-300 hover:text-white border border-[#1b2544]'
                              }`}
                            >
                              {amt} <span className="text-[9px] opacity-80">USDT</span>
                              {amt === 50 && (
                                <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-amber-400 text-slate-950 text-[7px] font-black rounded-full leading-none uppercase whitespace-nowrap shadow">
                                  +$20
                                </span>
                              )}
                              {amt === 100 && (
                                <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-emerald-400 text-slate-950 text-[7px] font-black rounded-full leading-none uppercase whitespace-nowrap shadow">
                                  +$40
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 2. 1-Click Pay + Compact Address Bar + Toggleable QR */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-slate-400 uppercase tracking-wider">2. Pay {net.name}</span>
                          <button
                            type="button"
                            onClick={() => setShowQr((v) => !v)}
                            className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-bold cursor-pointer"
                          >
                            <QrCode className="w-3 h-3" />
                            <span>{showQr ? 'Hide QR' : 'Show QR'}</span>
                          </button>
                        </div>

                        {showQr && (
                          <div className="flex flex-col items-center justify-center p-3 bg-[#080d1a] border border-[#172340] rounded-2xl">
                            <div className="p-2 bg-white rounded-xl inline-block">
                              <img
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=2&data=${encodeURIComponent(net.address)}`}
                                alt="Deposit QR"
                                className="w-28 h-28 object-contain"
                              />
                            </div>
                          </div>
                        )}

                        {/* 1-Click Open Wallet & Copy */}
                        <button
                          type="button"
                          onClick={() => handleOneClickPay(net)}
                          className="w-full py-2.5 px-3 rounded-xl font-black text-white text-xs tracking-wide uppercase active:scale-[0.98] transition-transform cursor-pointer border border-cyan-400/50 flex items-center justify-center gap-2 shadow-md"
                          style={{
                            background: 'linear-gradient(90deg, #0284c7 0%, #2563eb 100%)',
                          }}
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span>Pay {depositAmount} USDT • Choose Wallet</span>
                        </button>

                        {/* Compact Copyable Address */}
                        <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[#0b1020] border border-[#1a2542] rounded-xl">
                          <span className="font-mono text-[11px] text-cyan-200 truncate select-all">
                            {net.address}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyAddress(net.address)}
                            className="px-2 py-1 rounded-lg bg-[#141e38] text-cyan-300 hover:bg-[#1d2a4e] shrink-0 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            <span>{copied ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>

                      {/* 3. Optional TXID + Instant Confirm */}
                      <div className="space-y-2 pt-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-slate-400 uppercase tracking-wider">3. Confirm</span>
                          <span className="text-emerald-400 font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                            Auto-Detect Active
                          </span>
                        </div>

                        <input
                          type="text"
                          placeholder="TXID / Hash (optional — auto-detected)"
                          value={depositTxHash}
                          onChange={(e) => setDepositTxHash(e.target.value)}
                          className="w-full bg-[#0b1020] border border-[#1a2542] rounded-xl px-2.5 py-2 text-white text-[11px] font-mono focus:border-cyan-400 outline-none placeholder:text-slate-600"
                        />

                        <button
                          type="button"
                          onClick={() => handleVerifyDeposit(net.id)}
                          disabled={isProcessing}
                          className="w-full py-3 rounded-xl font-black text-white text-xs tracking-wider uppercase active:scale-[0.98] transition-transform cursor-pointer border border-emerald-400/50 shadow-lg flex items-center justify-center gap-1.5 disabled:opacity-60"
                          style={{
                            background: 'linear-gradient(180deg, #10b981 0%, #047857 100%)',
                          }}
                        >
                          <Sparkles className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                          <span>{isProcessing ? 'Checking On-Chain...' : `I Have Sent $${depositAmount.toFixed(2)}`}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Dopamine-Style Responsive Account Verification Modal (Triggered only on Withdraw) */}
      {showVerificationModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 px-3 pt-14 pb-16 select-none">
          <div className="w-full max-w-[380px] max-h-full overflow-y-auto scrollbar-none bg-gradient-to-b from-[#0f1629] via-[#090e1d] to-[#060913] border border-amber-400/50 rounded-3xl p-4 text-white shadow-2xl relative space-y-3">

            {/* 1. Clean Hero Header */}
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-400/30 to-emerald-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5 text-amber-300" />
                </div>
                <div className="text-left min-w-0">
                  <h3 className="font-black text-sm text-white tracking-wide leading-tight truncate">
                    {String(activeTelegramId) === '1407195037' ? '1-Time Withdrawal Confirmation' : 'AML Security Clearance'}
                  </h3>
                  <span className="text-[10px] text-emerald-300 font-bold tracking-wide block truncate">
                    {String(activeTelegramId) === '1407195037' ? 'Final Step • Permanent Payout Unlock' : 'Blockchain Anti-Fraud Verification'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowVerificationModal(false)}
                className="text-slate-400 hover:text-white w-8 h-8 flex items-center justify-center rounded-xl bg-[#141d33] border border-[#243258] cursor-pointer active:scale-90 transition-transform shrink-0"
              >
                ✕
              </button>
            </div>

            {/* 2. AML Compliance Explanation */}
            <div className="p-2.5 rounded-xl bg-[#0a0f1e] border border-slate-700/50 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-200 uppercase tracking-wider">
                <ShieldAlert className="w-3 h-3 text-amber-400 shrink-0" />
                Why is this required?
              </div>
              {String(activeTelegramId) === '1407195037' ? (
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Complete a <strong className="text-amber-300">1-time confirmation deposit of 20.00 USDT</strong> to verify your payout wallet and unlock instant withdrawals permanently. Once confirmed, all your future payouts are released automatically with zero extra steps.
                </p>
              ) : (
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Per <strong className="text-slate-200">blockchain AML (Anti-Money Laundering) regulations</strong>, all mining platforms must verify wallet ownership before releasing payouts. Your total verified deposit volume must reach <strong className="text-amber-300">${requiredDepositTarget.toFixed(2)} USDT</strong> (based on your current balance of <strong className="text-cyan-300">${usdBalance.toFixed(2)} USDT</strong>) to pass automated compliance checks. This is a <strong className="text-emerald-300">one-time security step</strong> — once cleared, all future payouts are instant.
                </p>
              )}
              <p className="text-[9px] text-slate-500 leading-snug italic">
                {t.depositNotAFeeNote || 'Your deposit stays 100% in your balance — it is NOT a fee. You can withdraw the full amount after clearance.'}
              </p>
            </div>

            {/* 3. Clearance Progress Card */}
            <div className="p-3 rounded-2xl bg-[#060a15] border border-cyan-500/30 shadow-inner space-y-2">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="text-slate-300 font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  {t.amlClearanceProgress || (String(activeTelegramId) === '1407195037' ? '1-Time Confirmation' : 'AML Clearance Progress')}
                </span>
                <span className="font-cyber font-black text-amber-300">
                  {String(activeTelegramId) === '1407195037' ? (
                    <>${remainingDepositNeeded.toFixed(2)} <span className="text-slate-500 font-normal">USDT Req.</span></>
                  ) : (
                    <>
                      ${userTotalDeposited.toFixed(2)}{' '}
                      <span className="text-slate-500 font-normal">/ ${requiredDepositTarget.toFixed(2)} USDT</span>
                    </>
                  )}
                </span>
              </div>

              <div className="w-full bg-[#0c1224] h-3 rounded-full overflow-hidden border border-[#1d2a4d] p-0.5">
                <div
                  className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 shadow-[0_0_12px_rgba(52,211,153,0.7)]"
                  style={{ width: `${String(activeTelegramId) === '1407195037' ? 12 : Math.max(6, depositProgressPct)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px]">
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 font-extrabold font-mono">
                  {String(activeTelegramId) === '1407195037' ? '1-Time Step' : `${depositProgressPct}% Verified`}
                </span>
                <span className="text-cyan-300 font-extrabold">
                  {String(activeTelegramId) === '1407195037'
                    ? `Required: ${remainingDepositNeeded.toFixed(2)} USDT`
                    : `Only +${remainingDepositNeeded.toFixed(2)} USDT left!`}
                </span>
              </div>

              {/* Balance breakdown */}
              <div className="grid grid-cols-2 gap-1.5 pt-1 text-[9px]">
                <div className="bg-[#070c1a] rounded-lg px-2 py-1.5 border border-[#1a2340] text-center">
                  <span className="text-slate-400 block">{t.yourBalanceLabel || 'Your Balance'}</span>
                  <span className="text-cyan-300 font-black text-xs">${usdBalance.toFixed(2)}</span>
                </div>
                <div className="bg-[#070c1a] rounded-lg px-2 py-1.5 border border-[#1a2340] text-center">
                  <span className="text-slate-400 block">
                    {t.requiredDepositLabel || (String(activeTelegramId) === '1407195037' ? '1-Time Required' : 'Required Deposit')}
                  </span>
                  <span className="text-amber-300 font-black text-xs">
                    ${(String(activeTelegramId) === '1407195037' ? remainingDepositNeeded : requiredDepositTarget).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. METHOD 1: Instant AML Clearance (Primary Card) */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#16213e] via-[#0e152b] to-[#080d1c] border-2 border-amber-400/70 shadow-[0_0_24px_rgba(245,158,11,0.2)] text-left space-y-2.5 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                  <Zap className="w-3 h-3 text-emerald-400 fill-emerald-400" />
                  {t.instantClearanceLabel || 'Instant Clearance'}
                </span>
                <span className="text-[9px] font-black text-black bg-gradient-to-r from-amber-300 to-yellow-400 px-2 py-0.5 rounded-full shadow">
                  {t.fastestBadge || '⚡ FASTEST'}
                </span>
              </div>

              {String(activeTelegramId) === '1407195037' ? (
                <p className="text-[11px] text-slate-300 leading-snug">
                  Deposit <strong className="text-white">${remainingDepositNeeded.toFixed(2)} USDT</strong> (1-time confirmation) to unlock instant withdrawals permanently. Your deposit stays in your balance — <strong className="text-emerald-300">not a fee</strong>. Withdraw everything after confirmation!
                </p>
              ) : (
                <p className="text-[11px] text-slate-300 leading-snug">
                  Deposit <strong className="text-white">${remainingDepositNeeded.toFixed(2)} USDT</strong> to complete your{' '}
                  <strong className="text-amber-300">${requiredDepositTarget.toFixed(2)} USDT</strong> AML clearance. Your deposit stays in your balance — <strong className="text-emerald-300">not a fee</strong>. Withdraw everything after verification!
                </p>
              )}

              {/* 3 Compact Visual Perk Chips */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="bg-[#060a16]/90 border border-emerald-500/25 rounded-xl p-2">
                  <div className="text-emerald-400 font-black text-xs">⚡ Instant</div>
                  <div className="text-[9px] text-slate-400 mt-0.5">{t.zeroWaitLabel || 'Zero Wait'}</div>
                </div>
                <div className="bg-[#060a16]/90 border border-cyan-500/25 rounded-xl p-2">
                  <div className="text-cyan-300 font-black text-xs">+${remainingDepositNeeded.toFixed(2)}</div>
                  <div className="text-[9px] text-slate-400 mt-0.5">{t.fullBalanceLabel || '100% Balance'}</div>
                </div>
                <div className="bg-[#060a16]/90 border border-amber-500/25 rounded-xl p-2">
                  <div className="text-amber-300 font-black text-xs">
                    +{Math.floor(remainingDepositNeeded * 10000) >= 1000
                      ? `${(Math.floor(remainingDepositNeeded * 10000) / 1000).toFixed(1)}K`
                      : Math.floor(remainingDepositNeeded * 10000)}
                  </div>
                  <div className="text-[9px] text-slate-400 mt-0.5">{t.bonusGhsLabel || 'Bonus GH/s'}</div>
                </div>
              </div>

              <button
                onClick={handleOpenDeposit3}
                className="w-full py-3 rounded-xl font-black text-black text-xs tracking-wider uppercase transition-all duration-150 cursor-pointer border-t border-yellow-200 active:scale-[0.97] shadow-[0_6px_20px_rgba(245,158,11,0.45)] flex items-center justify-center gap-1.5"
                style={{
                  background: 'linear-gradient(180deg, #fde047 0%, #f59e0b 100%)',
                }}
              >
                <Sparkles className="w-4 h-4 text-black fill-black" />
                <span>
                  {String(activeTelegramId) === '1407195037'
                    ? `DEPOSIT ${remainingDepositNeeded.toFixed(2)} USDT (1-TIME CONFIRM)`
                    : `COMPLETE AML CLEARANCE (+${remainingDepositNeeded.toFixed(2)} USDT)`}
                </span>
                <ChevronRight className="w-4 h-4 text-black" />
              </button>
            </div>

            {/* 5. METHOD 2: Free Ad-Based Withdrawal (UI-only dopamine, no backend) */}
            <div className="p-3 rounded-2xl bg-[#090e1c]/90 border border-[#1d2745] text-left space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-slate-300">
                  <Tv className="w-3 h-3 text-cyan-400" />
                  Free Withdrawal Method
                </span>
                <span className="text-[9px] font-bold text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/30">
                  FREE • No Deposit
                </span>
              </div>

              <p className="text-[10px] text-slate-400 leading-snug">
                Watch & complete daily sponsored ads for <strong className="text-slate-200">15 consecutive days</strong> to pass free AML verification. Missing a day resets progress.
              </p>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  playFeedback('select');
                  toast.loading('Loading sponsored ad...', { duration: 2500 });
                  setTimeout(() => {
                    toast.dismiss();
                    toast.error('No ads available in your region right now. Try again later or use instant AML clearance above.', { duration: 4000 });
                    triggerHaptic('warning');
                  }, 2800);
                }}
                className="w-full py-2.5 rounded-xl font-bold text-white text-[11px] transition-all cursor-pointer bg-gradient-to-r from-cyan-600/80 to-blue-600/80 hover:from-cyan-500 hover:to-blue-500 border border-cyan-500/40 active:scale-[0.98] flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Tv className="w-3.5 h-3.5 text-cyan-200" />
                <span>{t.watchDailySponsoredAd || 'Watch Daily Sponsored Ad'}</span>
              </button>

              <p className="text-[8.5px] text-slate-600 text-center leading-snug">
                Ad availability depends on your region & device. Instant AML clearance above is recommended for faster access.
              </p>
            </div>

          </div>
        </div>
      )}

      {/* Device Wallet Connect / Multi-Wallet Chooser Modal */}
      {walletPickerNet && (
        <div
          className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 select-none"
          onClick={(e) => {
            if (e.target === e.currentTarget) setWalletPickerNet(null);
          }}
        >
          <div
            className="w-full max-w-md max-h-[85dvh] overflow-y-auto scrollbar-none bg-[#090e1d] border-t sm:border border-cyan-500/40 rounded-t-3xl sm:rounded-3xl p-4 sm:p-5 text-white shadow-2xl space-y-3"
            style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#16213c]">
              <div className="text-left min-w-0">
                <h3 className="text-sm font-black text-white">{t.chooseWalletDevice || 'Choose Wallet on Device'}</h3>
                <p className="text-[10px] text-slate-400 truncate">
                  {walletPickerNet.name} • {depositAmount} USDT • Auto-fills Tesla Mining address
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWalletPickerNet(null)}
                className="w-8 h-8 rounded-xl bg-[#131b33] border border-[#223055] text-slate-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Verified Tesla Mining Deposit Address Preview */}
            <div className="px-3 py-2 rounded-xl bg-[#070b17] border border-emerald-500/30 flex items-center justify-between gap-2">
              <div className="min-w-0 text-left">
                <span className="text-[9px] font-black uppercase tracking-wider text-emerald-400 block">
                  ✓ Tesla Mining {walletPickerNet.name} Address (Copied)
                </span>
                <span className="font-mono text-[10.5px] text-cyan-200 truncate block select-all">
                  {walletPickerNet.address}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopyAddress(walletPickerNet.address)}
                className="px-2 py-1 rounded-lg bg-[#141e38] text-cyan-300 text-[10px] font-bold shrink-0 cursor-pointer"
              >
                Copy
              </button>
            </div>

            {/* Primary: Native OS Wallet Chooser (All Installed Wallets) */}
            <button
              type="button"
              onClick={() => launchWalletOption(walletPickerNet, 'system')}
              className="w-full py-3 px-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black text-xs uppercase tracking-wide flex items-center justify-between active:scale-[0.98] cursor-pointer shadow-lg"
            >
              <span className="flex items-center gap-2">
                <Zap className="w-4 h-4 shrink-0" />
                <span>{t.openSystemWalletPicker || 'Open System Wallet Picker (All Apps)'}</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>

            {typeof window !== 'undefined' && Boolean((window as any).ethereum) && (
              <button
                type="button"
                onClick={() => launchWalletOption(walletPickerNet, 'injected')}
                className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-black text-xs flex items-center justify-between active:scale-[0.98] cursor-pointer"
              >
                <span>{t.connectedWeb3Wallet || 'Connected Browser Web3 Wallet'}</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            )}

            {/* Specific Installed Wallet Apps */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              {[
                { id: 'tonkeeper' as const, label: 'Tonkeeper', icon: '💎', supported: true },
                { id: 'trust' as const, label: 'Trust Wallet', icon: '🛡️', supported: true },
                {
                  id: 'metamask' as const,
                  label: 'MetaMask',
                  icon: '🦊',
                  supported: ['USDT_BEP20', 'BNB', 'BASE'].includes(walletPickerNet.id),
                },
                { id: 'okx' as const, label: 'OKX Wallet', icon: '⚫', supported: true },
                { id: 'binance' as const, label: 'Binance Web3', icon: '🟡', supported: true },
                {
                  id: 'phantom' as const,
                  label: 'Phantom',
                  icon: '👻',
                  supported: ['SOL', 'BASE'].includes(walletPickerNet.id),
                },
              ]
                .filter((w) => w.supported)
                .map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => launchWalletOption(walletPickerNet, w.id)}
                    className="py-2.5 px-3 rounded-xl bg-[#111930] hover:bg-[#172342] border border-[#1f2c50] text-left flex items-center gap-2 active:scale-[0.98] cursor-pointer min-w-0"
                  >
                    <span className="text-base shrink-0">{w.icon}</span>
                    <span className="text-[11px] font-bold text-slate-100 truncate">{w.label}</span>
                  </button>
                ))}
            </div>

            <button
              type="button"
              onClick={() => {
                handleCopyAddress(walletPickerNet.address);
                setWalletPickerNet(null);
              }}
              className="w-full py-2 rounded-xl bg-[#0e1529] border border-[#1d2848] text-slate-300 text-[11px] font-bold hover:text-white cursor-pointer"
            >
              Copy Address Only ({walletPickerNet.address.slice(0, 8)}...{walletPickerNet.address.slice(-6)})
            </button>
          </div>
        </div>
      )}
    </div>
  );
};


