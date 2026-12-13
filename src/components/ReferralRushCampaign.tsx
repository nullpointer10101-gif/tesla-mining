import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Flame,
  Copy,
  Check,
  Share2,
  Gift,
  Users,
  ShieldCheck,
  Lock,
  Sparkles,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Wallet,
  RefreshCw,
  Trophy,
  ArrowRight,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Crown,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { getActiveTelegramId, TelegramService } from '../services/telegram';
import { triggerHaptic } from '../utils/telegram';
import { playFeedback } from '../services/sound';
import { useLanguage } from '../i18n/LanguageContext';

interface ReferralRushCampaignProps {
  isOpen: boolean;
  onClose: () => void;
  onSummaryUpdate?: (availableCount: number) => void;
}

interface MilestoneItem {
  id: string;
  targetReferrals: number;
  rewardGram: number;
  title?: string;
  badge?: string;
  status: 'LOCKED' | 'AVAILABLE' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'PAID';
  claimId?: string | null;
  payoutId?: string | null;
  payoutStatus?: string | null;
  walletAddress?: string | null;
  payoutMethod?: string | null;
  submittedAt?: number | null;
  paidAt?: number | null;
  remainingToUnlock: number;
  progressPercent: number;
}

const PAYOUT_CHANNEL_URL = 'https://t.me/TeslaMiningPayouts';

const FALLBACK_MILESTONES: MilestoneItem[] = [
  { id: 'ms_5', targetReferrals: 5, rewardGram: 0.05, title: 'Spark Starter', badge: '⚡', status: 'LOCKED', remainingToUnlock: 5, progressPercent: 0 },
  { id: 'ms_10', targetReferrals: 10, rewardGram: 0.10, title: 'Grid Builder', badge: '🔋', status: 'LOCKED', remainingToUnlock: 10, progressPercent: 0 },
  { id: 'ms_25', targetReferrals: 25, rewardGram: 0.25, title: 'Volt Surge', badge: '🔥', status: 'LOCKED', remainingToUnlock: 25, progressPercent: 0 },
  { id: 'ms_50', targetReferrals: 50, rewardGram: 0.50, title: 'Cyber Captain', badge: '🚀', status: 'LOCKED', remainingToUnlock: 50, progressPercent: 0 },
  { id: 'ms_100', targetReferrals: 100, rewardGram: 1.00, title: 'Reactor Boss', badge: '💎', status: 'LOCKED', remainingToUnlock: 100, progressPercent: 0 },
  { id: 'ms_150', targetReferrals: 150, rewardGram: 1.50, title: 'Hyperion Ace', badge: '🌟', status: 'LOCKED', remainingToUnlock: 150, progressPercent: 0 },
  { id: 'ms_200', targetReferrals: 200, rewardGram: 2.00, title: 'Plasma Titan', badge: '👑', status: 'LOCKED', remainingToUnlock: 200, progressPercent: 0 },
  { id: 'ms_250', targetReferrals: 250, rewardGram: 2.50, title: 'Quantum Elite', badge: '🏆', status: 'LOCKED', remainingToUnlock: 250, progressPercent: 0 },
  { id: 'ms_300', targetReferrals: 300, rewardGram: 3.00, title: 'Solar Monarch', badge: '☀️', status: 'LOCKED', remainingToUnlock: 300, progressPercent: 0 },
  { id: 'ms_350', targetReferrals: 350, rewardGram: 3.50, title: 'Nova Legend', badge: '☄️', status: 'LOCKED', remainingToUnlock: 350, progressPercent: 0 },
  { id: 'ms_400', targetReferrals: 400, rewardGram: 4.00, title: 'Galactic Baron', badge: '🌌', status: 'LOCKED', remainingToUnlock: 400, progressPercent: 0 },
  { id: 'ms_450', targetReferrals: 450, rewardGram: 4.50, title: 'Apex Overlord', badge: '🔱', status: 'LOCKED', remainingToUnlock: 450, progressPercent: 0 },
  { id: 'ms_500', targetReferrals: 500, rewardGram: 5.00, title: 'Tesla Grandmaster', badge: '💠', status: 'LOCKED', remainingToUnlock: 500, progressPercent: 0 },
];

const TIER_COLORS = [
  '#06b6d4', // 5 - cyan
  '#3b82f6', // 10 - blue
  '#8b5cf6', // 25 - violet
  '#ec4899', // 50 - pink
  '#f59e0b', // 100 - amber
  '#10b981', // 150 - emerald
  '#f43f5e', // 200 - rose
  '#eab308', // 250 - gold
  '#fb923c', // 300 - orange
  '#a855f7', // 350 - purple
  '#14b8a6', // 400 - teal
  '#ef4444', // 450 - red
  '#fbbf24', // 500 - grandmaster gold
];

export const ReferralRushCampaign: React.FC<ReferralRushCampaignProps> = ({
  isOpen,
  onClose,
  onSummaryUpdate,
}) => {
  const { t } = useLanguage();
  const telegramId = getActiveTelegramId();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(`tesla_rush_cache_${telegramId}`);
        if (cached) return JSON.parse(cached);
      } catch (_) {}
    }
    return null;
  });
  const [copied, setCopied] = useState(false);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [activeSubTab, setActiveSubTab] = useState<'roadmap' | 'friends' | 'payouts'>('roadmap');

  // Claim Modal State
  const [claimMilestone, setClaimMilestone] = useState<MilestoneItem | null>(null);
  const [payoutMethod, setPayoutMethod] = useState<'USDT_BEP20' | 'GRAM_TON'>('GRAM_TON');
  const [walletAddress, setWalletAddress] = useState('');
  const [walletError, setWalletError] = useState<string | null>(null);
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const loadCampaign = useCallback(async (isRetry = false) => {
    try {
      setLoading(true);
      const res = await api.getReferralCampaign(telegramId);
      setData(res);
      if (typeof window !== 'undefined' && res) {
        try {
          localStorage.setItem(`tesla_rush_cache_${telegramId}`, JSON.stringify(res));
        } catch (_) {}
      }
      if (onSummaryUpdate && res?.stats) {
        onSummaryUpdate(res.stats.availableToClaimCount || 0);
      }
      if (Array.isArray(res?.milestones) && res.milestones.length > 0) {
        const availIdx = res.milestones.findIndex((m: MilestoneItem) => m.status === 'AVAILABLE');
        const nextLockedIdx = res.milestones.findIndex((m: MilestoneItem) => m.status === 'LOCKED');
        if (availIdx !== -1) setSpotlightIdx(availIdx);
        else if (nextLockedIdx !== -1) setSpotlightIdx(nextLockedIdx);
      }
    } catch (e) {
      if (!isRetry) {
        setTimeout(() => loadCampaign(true), 2500);
      } else {
        toast.error('Server is waking up. Tap refresh in a few seconds.');
      }
    } finally {
      setLoading(false);
    }
  }, [telegramId, onSummaryUpdate]);

  useEffect(() => {
    if (isOpen) {
      loadCampaign();
    }
  }, [isOpen, loadCampaign]);

  if (!isOpen) return null;

  const campaign = data?.campaign || {
    name: 'Referral Rush',
    tagline: 'Real Friends. Real Rewards.',
    minQualifyingTasks: 3,
    requirementBanner: 'Your invited friends must complete at least 3 Promoter tasks to count as valid referrals.',
  };
  const stats = data?.stats || {
    validReferrals: 0,
    pendingReferrals: 0,
    joinedReferrals: 0,
    rejectedReferrals: 0,
    totalInvited: 0,
    totalRewardsEarnedGram: 0,
    totalRewardsPendingGram: 0,
    availableToClaimCount: 0,
  };
  const milestones: MilestoneItem[] = (Array.isArray(data?.milestones) && data.milestones.length > 0)
    ? data.milestones
    : FALLBACK_MILESTONES;
  const referralHistory: any[] = data?.referralHistory || [];
  const payoutHistory: any[] = data?.payoutHistory || [];
  const inviteLink: string = data?.inviteLink || `https://t.me/teslaFarmbot?start=rr_${telegramId}`;
  const motivationMessage: string = data?.motivationMessage || 'Real friends. Real tasks. Real rewards.';

  const currentMs: MilestoneItem | null = milestones[spotlightIdx] || milestones[0] || null;
  const accentColor = TIER_COLORS[spotlightIdx % TIER_COLORS.length] || '#f59e0b';

  const openPayoutChannel = () => {
    triggerHaptic('light');
    try {
      TelegramService.openTelegramLink(PAYOUT_CHANNEL_URL);
    } catch (_) {
      window.open(PAYOUT_CHANNEL_URL, '_blank');
    }
  };

  const handleCopyLink = () => {
    triggerHaptic('light');
    try {
      playFeedback('tap');
    } catch (_) {}
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    toast.success('Invite link copied!', { icon: '⚡' });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareLink = () => {
    triggerHaptic('medium');
    try {
      playFeedback('tap');
    } catch (_) {}
    const shareText = `🚀 Join me in ${campaign.name} on Tesla Mining!\n\nComplete 3 Promoter tasks and unlock real GRAM & USDT rewards!\n👇 Join now:`;
    const tgShareUrl = `https://t.me/share/url?url=${encodeURIComponent(inviteLink)}&text=${encodeURIComponent(shareText)}`;
    const tg = (window as any).Telegram?.WebApp;
    if (tg && typeof tg.openTelegramLink === 'function') {
      tg.openTelegramLink(tgShareUrl);
    } else if (typeof navigator !== 'undefined' && (navigator as any).share) {
      (navigator as any).share({ title: campaign.name, text: shareText, url: inviteLink }).catch(() => {
        window.open(tgShareUrl, '_blank');
      });
    } else {
      window.open(tgShareUrl, '_blank');
    }
  };

  const validateWalletClient = (method: 'USDT_BEP20' | 'GRAM_TON', addr: string): string | null => {
    const clean = addr.replace(/\s+/g, '').trim();
    if (!clean) return 'Please enter your wallet address.';
    if (method === 'USDT_BEP20') {
      if (!/^0x[a-fA-F0-9]{40}$/.test(clean)) {
        return 'Invalid USDT (BEP20 / BSC) address. Must start with 0x followed by 40 hex characters.';
      }
      return null;
    }
    const isFriendly = /^(EQ|UQ|kQ|0Q)[A-Za-z0-9_+/=-]{44,48}$/.test(clean);
    const isRaw = /^0:[a-fA-F0-9]{64}$/.test(clean);
    if (!isFriendly && !isRaw) {
      return 'Invalid GRAM Wallet address. Must be a valid TON/GRAM address (EQ... / UQ...).';
    }
    return null;
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimMilestone) return;

    const err = validateWalletClient(payoutMethod, walletAddress);
    if (err) {
      setWalletError(err);
      triggerHaptic('heavy');
      return;
    }

    setWalletError(null);
    setSubmittingClaim(true);
    try {
      const res = await api.claimReferralCampaignMilestone(
        {
          milestoneId: claimMilestone.id,
          payoutMethod,
          walletAddress: walletAddress.trim(),
        },
        telegramId
      );
      if (res?.success) {
        confetti({ particleCount: 110, spread: 90, origin: { y: 0.55 } });
        triggerHaptic('heavy');
        try {
          playFeedback('success');
        } catch (_) {}
        toast.success('Claim submitted for Admin Review!', { icon: '🎉', duration: 4500 });
        setClaimMilestone(null);
        setWalletAddress('');
        await loadCampaign();
        setActiveSubTab('payouts');
      } else {
        toast.error(res?.error || 'Failed to submit claim.');
      }
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Error submitting claim. Please try again.';
      setWalletError(msg);
      toast.error(msg);
    } finally {
      setSubmittingClaim(false);
    }
  };

  const renderFriendBadge = (status: string) => {
    switch (status) {
      case 'VALID':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            <CheckCircle2 className="w-3 h-3" /> Valid
          </span>
        );
      case 'QUALIFIED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
            <ShieldCheck className="w-3 h-3" /> Qualified
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40">
            <Clock className="w-3 h-3" /> Pending
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-red-500/20 text-red-300 border border-red-500/40">
            <XCircle className="w-3 h-3" /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-500/20 text-slate-300 border border-slate-500/40">
            <Users className="w-3 h-3" /> Joined
          </span>
        );
    }
  };

  const renderPayoutBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/50">
            <CheckCircle2 className="w-3 h-3" /> Paid
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-400/50">
            <ShieldCheck className="w-3 h-3" /> Approved
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black bg-red-500/20 text-red-300 border border-red-400/50">
            <XCircle className="w-3 h-3" /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-400/50 animate-pulse">
            <Clock className="w-3 h-3" /> Pending Review
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/90 p-0 sm:p-4 select-none">
      <div className="w-full max-w-md h-[94dvh] sm:h-[90dvh] max-h-[820px] bg-[#060914] border-t sm:border border-cyan-500/40 rounded-t-[28px] sm:rounded-3xl flex flex-col overflow-hidden shadow-[0_0_80px_rgba(6,182,212,0.25)] relative text-white">
        {/* Top Handle (mobile) */}
        <div className="w-10 h-1 bg-white/25 rounded-full mx-auto mt-2 -mb-1 sm:hidden shrink-0" />

        {/* 1. GAME MODAL HEADER + AUTHENTICATED LATEST PAYOUTS BAR */}
        <div className="w-full px-4 pt-3 pb-2.5 bg-[#0b1224] border-b border-[#1a294a] shrink-0 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 flex items-center justify-center shadow-[0_0_16px_rgba(245,158,11,0.5)] shrink-0">
                <Flame className="w-5 h-5 text-white fill-white/80" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-cyber font-black text-sm text-white tracking-wider uppercase truncate">
                    {campaign.name}
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 text-[9px] font-cyber font-bold border border-emerald-400/40 shrink-0">
                    LIVE
                  </span>
                </div>
                <p className="text-[10px] text-amber-300 font-bold truncate">
                  {motivationMessage}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => loadCampaign()}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => {
                  try { playFeedback('tap'); } catch (_) {}
                  onClose();
                }}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 flex items-center justify-center text-slate-300 hover:text-rose-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* LATEST PAYOUTS VERIFIED BAR (OPENS PAYOUT CHANNEL) */}
          <button
            type="button"
            onClick={openPayoutChannel}
            className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#07261c] via-[#0a1d2e] to-[#082421] border border-emerald-400/40 hover:border-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.2)] active:scale-[0.99] transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-85" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span className="text-[10.5px] font-extrabold text-emerald-300 truncate">
                Latest Payouts • Live Proofs Channel
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase text-black bg-emerald-400 group-hover:bg-emerald-300 px-2 py-0.5 rounded-lg shrink-0">
              Verify <ExternalLink className="w-2.5 h-2.5" />
            </span>
          </button>
        </div>

        {/* Scrollable Game Body */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 scrollbar-none overscroll-contain">
          {/* 2. COMPACT DOPAMINE HUD (VALID FRIENDS + GRAM EARNED) */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl p-2.5 bg-[#0d1730] border border-cyan-500/30 flex items-center justify-between shadow-inner">
              <div>
                <div className="text-[9.5px] font-cyber uppercase text-cyan-300 tracking-wider">{t.validFriendsLabel || 'Valid Friends'}</div>
                <div className="text-xl font-black text-white leading-tight mt-0.5">
                  {stats.validReferrals}
                  <span className="text-[10px] font-bold text-slate-400 ml-1">
                    ({stats.pendingReferrals + stats.joinedReferrals} pend)
                  </span>
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-cyan-300" />
              </div>
            </div>

            <div className="rounded-2xl p-2.5 bg-[#0d1730] border border-amber-500/30 flex items-center justify-between shadow-inner">
              <div>
                <div className="text-[9.5px] font-cyber uppercase text-amber-300 tracking-wider">{t.gramEarnedLabel || 'GRAM Earned'}</div>
                <div className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-emerald-300 leading-tight mt-0.5">
                  {Number(stats.totalRewardsEarnedGram || 0).toFixed(2)}
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
                <Trophy className="w-5 h-5 text-amber-300" />
              </div>
            </div>
          </div>

          {/* 3. INTERACTIVE SPOTLIGHT MILESTONE VAULT (DOPAMINE CAROUSEL) */}
          {currentMs && (
            <div
              className="relative rounded-3xl p-4 border-2 overflow-hidden transition-all duration-300"
              style={{
                borderColor: currentMs.status === 'AVAILABLE' ? '#10b981' : accentColor,
                background: 'linear-gradient(145deg, #0f1b38 0%, #070c1b 60%, #120922 100%)',
                boxShadow: `0 0 32px ${currentMs.status === 'AVAILABLE' ? 'rgba(16,185,129,0.35)' : accentColor + '33'}`,
              }}
            >
              {/* Top Tier Pills & Arrows */}
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setSpotlightIdx((prev) => (prev - 1 + milestones.length) % milestones.length);
                  }}
                  className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center cursor-pointer active:scale-90"
                >
                  <ChevronLeft className="w-4 h-4 text-white" />
                </button>

                <div className="flex items-center gap-1.5">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-cyber font-black uppercase tracking-wider border"
                    style={{
                      color: accentColor,
                      borderColor: `${accentColor}66`,
                      backgroundColor: `${accentColor}1a`,
                    }}
                  >
                    {currentMs.badge || '🏆'} {currentMs.title || `${currentMs.targetReferrals} FRIENDS`}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {spotlightIdx + 1}/{milestones.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setSpotlightIdx((prev) => (prev + 1) % milestones.length);
                  }}
                  className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center cursor-pointer active:scale-90"
                >
                  <ChevronRight className="w-4 h-4 text-white" />
                </button>
              </div>

              {/* Center Vault Showcase */}
              <div className="flex flex-col items-center text-center space-y-2 py-1">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl border-2 shadow-2xl"
                  style={{
                    borderColor: currentMs.status === 'AVAILABLE' ? '#34d399' : accentColor,
                    background: 'linear-gradient(135deg, #162447 0%, #090f20 100%)',
                    boxShadow: `0 0 26px ${currentMs.status === 'AVAILABLE' ? 'rgba(52,211,153,0.55)' : accentColor + '66'}`,
                  }}
                >
                  {currentMs.targetReferrals >= 200 ? <Crown className="w-8 h-8 text-amber-300" /> : currentMs.badge || '🎁'}
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-widest text-slate-300">
                    {currentMs.targetReferrals} Valid Referrals Reward
                  </div>
                  <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-emerald-300 drop-shadow-[0_0_18px_rgba(251,191,36,0.5)]">
                    +{Number(currentMs.rewardGram).toFixed(2)} GRAM
                  </div>
                </div>

                {/* Progress Bar inside Vault */}
                <div className="w-full space-y-1 pt-1">
                  <div className="w-full h-3 rounded-full bg-black/60 border border-white/15 overflow-hidden p-0.5">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.max(currentMs.progressPercent, stats.validReferrals > 0 ? 6 : 0)}%`,
                        background: `linear-gradient(90deg, ${accentColor}, #10b981)`,
                        boxShadow: `0 0 12px ${accentColor}`,
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-bold text-slate-300">
                    <span>{stats.validReferrals} / {currentMs.targetReferrals} Valid</span>
                    <span>
                      {currentMs.remainingToUnlock > 0
                        ? `${currentMs.remainingToUnlock} more to unlock`
                        : 'Milestone Reached!'}
                    </span>
                  </div>
                </div>

                {/* Primary 3D Action Button inside Vault */}
                <div className="w-full pt-1">
                  {currentMs.status === 'AVAILABLE' ? (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('heavy');
                        setClaimMilestone(currentMs);
                        setWalletError(null);
                      }}
                      className="w-full py-3 rounded-2xl font-black text-xs uppercase tracking-wider text-black bg-gradient-to-b from-emerald-300 to-emerald-500 border-b-4 border-emerald-700 shadow-[0_0_24px_rgba(16,185,129,0.65)] active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Gift className="w-4 h-4" /> CLAIM +{Number(currentMs.rewardGram).toFixed(2)} GRAM NOW
                    </button>
                  ) : currentMs.status === 'LOCKED' ? (
                    <button
                      type="button"
                      onClick={handleShareLink}
                      className="w-full py-3 rounded-2xl font-black text-xs uppercase tracking-wider text-white bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 border-b-4 border-rose-700 shadow-[0_0_22px_rgba(245,158,11,0.45)] active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Share2 className="w-4 h-4" /> INVITE FRIENDS TO UNLOCK
                    </button>
                  ) : (
                    <div className="flex items-center justify-center py-1">
                      {renderPayoutBadge(currentMs.status)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. MANDATORY QUALIFICATION RULE (CLEAR & COMPACT) */}
          <div className="rounded-2xl px-3 py-2.5 bg-amber-500/10 border border-amber-400/40 flex items-center gap-2.5">
            <Zap className="w-4 h-4 text-amber-300 shrink-0 fill-amber-300" />
            <p className="text-[11px] font-extrabold text-amber-200 leading-snug">
              {campaign.requirementBanner}
            </p>
          </div>

          {/* 5. INVITE LINK COPY + SHARE BAR */}
          <div className="rounded-2xl p-2.5 bg-[#0b1328] border border-[#1d2d54] flex items-center gap-2">
            <span className="text-[10.5px] font-mono text-cyan-300 truncate flex-1 pl-1 select-all">
              {inviteLink}
            </span>
            <button
              type="button"
              onClick={handleCopyLink}
              className="px-2.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[10.5px] font-black flex items-center gap-1 cursor-pointer active:scale-95 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={handleShareLink}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black text-[10.5px] font-black flex items-center gap-1 cursor-pointer active:scale-95 shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" /> Share
            </button>
          </div>

          {/* 6. SUB-TABS: ROADMAP / FRIENDS / CLAIMS */}
          <div className="grid grid-cols-3 bg-[#0b1328] p-1 rounded-2xl border border-[#1d2d54] gap-1">
            <button
              type="button"
              onClick={() => setActiveSubTab('roadmap')}
              className={`py-2 rounded-xl text-[10.5px] font-black transition-all cursor-pointer ${
                activeSubTab === 'roadmap'
                  ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-black shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              🏆 Roadmap ({milestones.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('friends')}
              className={`py-2 rounded-xl text-[10.5px] font-black transition-all cursor-pointer ${
                activeSubTab === 'friends'
                  ? 'bg-gradient-to-r from-amber-400 to-rose-500 text-black shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              👥 Friends ({referralHistory.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('payouts')}
              className={`py-2 rounded-xl text-[10.5px] font-black transition-all cursor-pointer ${
                activeSubTab === 'payouts'
                  ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-black shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              💸 Claims ({payoutHistory.length})
            </button>
          </div>

          {/* ROADMAP GRID */}
          {activeSubTab === 'roadmap' && (
            <div className="grid grid-cols-2 gap-2 pb-4">
              {milestones.map((ms, i) => {
                const isAvail = ms.status === 'AVAILABLE';
                const isLock = ms.status === 'LOCKED';
                return (
                  <button
                    key={ms.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setSpotlightIdx(i);
                      if (isAvail) {
                        setClaimMilestone(ms);
                        setWalletError(null);
                      }
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer active:scale-95 ${
                      isAvail
                        ? 'bg-emerald-950/60 border-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.3)]'
                        : spotlightIdx === i
                          ? 'bg-[#121f3d] border-cyan-400'
                          : 'bg-[#0b1224] border-[#1b2948] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-base">{ms.badge || '🎁'}</span>
                      {isAvail ? (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-black text-[9px] font-black">
                          CLAIM
                        </span>
                      ) : isLock ? (
                        <Lock className="w-3 h-3 text-slate-400" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-300" />
                      )}
                    </div>
                    <div className="text-xs font-black text-white">{ms.targetReferrals} Valid Refs</div>
                    <div className="text-sm font-black text-amber-300">+{Number(ms.rewardGram).toFixed(2)} GRAM</div>
                  </button>
                );
              })}
            </div>
          )}

          {/* FRIENDS LIST */}
          {activeSubTab === 'friends' && (
            <div className="space-y-2 pb-4">
              {referralHistory.length === 0 ? (
                <div className="rounded-2xl p-5 bg-[#0b1224] border border-[#1b2948] text-center space-y-1.5">
                  <Users className="w-7 h-7 text-cyan-400 mx-auto" />
                  <div className="text-xs font-black text-white">{t.noFriendsInvitedYet || 'No Friends Invited Yet'}</div>
                  <p className="text-[11px] text-slate-400">
                    Share your link. New friends who complete {campaign.minQualifyingTasks} Promoter tasks become Valid!
                  </p>
                </div>
              ) : (
                referralHistory.map((ref) => (
                  <div
                    key={ref.id}
                    className="rounded-2xl p-3 bg-[#0b1224] border border-[#1b2948] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white truncate">{ref.name}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Tasks: <strong className="text-cyan-300">{ref.completedTasksCount}/{ref.requiredTasksCount}</strong> • {new Date(ref.joinedAt).toLocaleDateString()}
                      </div>
                      {ref.rejectionReason && (
                        <div className="text-[10px] text-red-400 mt-0.5">{ref.rejectionReason}</div>
                      )}
                    </div>
                    {renderFriendBadge(ref.status)}
                  </div>
                ))
              )}
            </div>
          )}

          {/* PAYOUT CLAIMS */}
          {activeSubTab === 'payouts' && (
            <div className="space-y-2 pb-4">
              {payoutHistory.length === 0 ? (
                <div className="rounded-2xl p-5 bg-[#0b1224] border border-[#1b2948] text-center space-y-1.5">
                  <Gift className="w-7 h-7 text-amber-400 mx-auto" />
                  <div className="text-xs font-black text-white">{t.noClaimsSubmittedYet || 'No Claims Submitted Yet'}</div>
                  <p className="text-[11px] text-slate-400">
                    Reach 5 valid referrals to unlock your first GRAM reward!
                  </p>
                </div>
              ) : (
                payoutHistory.map((p) => (
                  <div key={p.id} className="rounded-2xl p-3 bg-[#0b1224] border border-[#1b2948] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-black text-white">{p.milestoneTarget} Valid Refs</div>
                        <div className="text-sm font-black text-amber-300">{Number(p.rewardGram).toFixed(2)} GRAM</div>
                      </div>
                      {renderPayoutBadge(p.status)}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono break-all bg-black/40 p-2 rounded-xl">
                      {p.payoutMethod} • {p.walletAddress}
                      {p.txHash && <div className="text-emerald-300 mt-0.5">TX: {p.txHash}</div>}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* DEDICATED CLAIM & WALLET SUBMISSION MODAL */}
        {claimMilestone && (
          <div className="absolute inset-0 z-30 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
            <form
              onSubmit={handleSubmitClaim}
              className="w-full max-w-md rounded-3xl bg-[#0e172e] border border-emerald-400/50 p-5 space-y-4 shadow-[0_0_50px_rgba(16,185,129,0.3)]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-emerald-400" /> Claim Milestone Reward
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {claimMilestone.targetReferrals} Valid Referrals •{' '}
                    <span className="text-amber-300 font-black">
                      +{Number(claimMilestone.rewardGram).toFixed(2)} GRAM
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setClaimMilestone(null)}
                  className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
                  1. Select Payout Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => { setPayoutMethod('USDT_BEP20'); setWalletError(null); }}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      payoutMethod === 'USDT_BEP20'
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : 'bg-black/40 border-white/10 text-slate-400'
                    }`}
                  >
                    <div className="text-xs font-black">USDT (BEP20)</div>
                    <div className="text-[10px] opacity-75">BNB Smart Chain</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPayoutMethod('GRAM_TON'); setWalletError(null); }}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      payoutMethod === 'GRAM_TON'
                        ? 'bg-cyan-500/20 border-cyan-400 text-white'
                        : 'bg-black/40 border-white/10 text-slate-400'
                    }`}
                  >
                    <div className="text-xs font-black">GRAM Wallet</div>
                    <div className="text-[10px] opacity-75">TON / GRAM Network</div>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
                  2. Enter {payoutMethod === 'USDT_BEP20' ? 'BEP20 (0x...)' : 'GRAM / TON'} Wallet Address
                </label>
                <input
                  type="text"
                  value={walletAddress}
                  onChange={(e) => { setWalletAddress(e.target.value); setWalletError(null); }}
                  placeholder={
                    payoutMethod === 'USDT_BEP20'
                      ? '0x742d35Cc6634C0532925a3b844Bc454e4438f44e'
                      : 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6'
                  }
                  className="w-full px-3.5 py-3 rounded-xl bg-black/60 border border-white/15 focus:border-emerald-400 outline-none text-xs font-mono text-white placeholder:text-slate-600"
                />
                {walletError && (
                  <p className="text-[11px] text-red-400 font-bold flex items-start gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {walletError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submittingClaim}
                className="w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider text-black bg-gradient-to-b from-emerald-300 to-emerald-500 border-b-4 border-emerald-700 shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {submittingClaim ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Submitting...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Submit Claim Request
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
