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
  Megaphone,
} from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { getActiveTelegramId, TelegramService } from '../services/telegram';
import { triggerHaptic } from '../utils/telegram';
import { playFeedback } from '../services/sound';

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

export const ReferralRushCampaign: React.FC<ReferralRushCampaignProps> = ({
  isOpen,
  onClose,
  onSummaryUpdate,
}) => {
  const telegramId = getActiveTelegramId();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'milestones' | 'friends' | 'payouts'>('milestones');

  // Claim Modal State
  const [claimMilestone, setClaimMilestone] = useState<MilestoneItem | null>(null);
  const [payoutMethod, setPayoutMethod] = useState<'USDT_BEP20' | 'GRAM_TON'>('GRAM_TON');
  const [walletAddress, setWalletAddress] = useState('');
  const [walletError, setWalletError] = useState<string | null>(null);
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const loadCampaign = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getReferralCampaign(telegramId);
      setData(res);
      if (onSummaryUpdate && res?.stats) {
        onSummaryUpdate(res.stats.availableToClaimCount || 0);
      }
    } catch (e) {
      toast.error('Unable to load Referral Rush campaign.');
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
  const milestones: MilestoneItem[] = data?.milestones || [];
  const nextMilestone: MilestoneItem | null = data?.nextMilestone || null;
  const referralHistory: any[] = data?.referralHistory || [];
  const payoutHistory: any[] = data?.payoutHistory || [];
  const inviteLink: string = data?.inviteLink || `https://t.me/teslaFarmbot?start=rr_${telegramId}`;
  const motivationMessage: string = data?.motivationMessage || 'Real friends. Real tasks. Real rewards.';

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
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    toast.success('Referral Rush link copied!', { icon: '⚡' });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareLink = () => {
    triggerHaptic('medium');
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
    const clean = addr.trim();
    if (!clean) return 'Please enter your wallet address.';
    if (method === 'USDT_BEP20') {
      if (!/^0x[a-fA-F0-9]{40}$/.test(clean)) {
        return 'Invalid USDT (BEP20 / BSC) address. Must start with 0x followed by 40 hex characters.';
      }
      return null;
    }
    const isFriendly = /^(EQ|UQ|kQ|0Q)[A-Za-z0-9_-]{46}$/.test(clean);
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
        confetti({ particleCount: 100, spread: 85, origin: { y: 0.6 } });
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

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'VALID':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.25)]">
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

  const renderPayoutStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow-[0_0_12px_rgba(16,185,129,0.3)]">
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

  const nextTarget = nextMilestone?.targetReferrals || 5;
  const progressPct = Math.min(100, Math.floor((stats.validReferrals / nextTarget) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-0 sm:p-4 overflow-hidden">
      <div className="relative w-full max-w-[460px] h-[100dvh] sm:h-[90dvh] bg-[#07020b] sm:rounded-[32px] border-0 sm:border sm:border-rose-500/40 shadow-[0_0_90px_rgba(244,63,94,0.3)] flex flex-col overflow-hidden text-white">
        {/* Ambient Crimson & Gold Glows */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-52 bg-gradient-to-b from-rose-600/30 via-amber-500/20 to-transparent blur-3xl pointer-events-none" />

        {/* 1. DOPAMINE HEADER */}
        <div className="relative z-10 px-4 pt-4 pb-3 border-b border-white/10 bg-[#0d0413]/95 backdrop-blur-md shrink-0 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-300 via-orange-500 to-rose-600 flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.5)] border border-amber-200/40">
                <Flame className="w-5 h-5 text-white fill-white/80" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-lg font-black tracking-wide uppercase text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-rose-400 drop-shadow">
                    {campaign.name}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow-[0_0_8px_rgba(16,185,129,0.4)]">
                    LIVE
                  </span>
                </div>
                <p className="text-[11px] text-amber-200/80 font-bold">{campaign.tagline}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={loadCampaign}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-colors cursor-pointer"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-400' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-200 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* AUTHENTICATED LATEST PAYOUTS BAR (OPENS PAYOUT CHANNEL) */}
          <button
            type="button"
            onClick={openPayoutChannel}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-950/80 via-[#071f17] to-cyan-950/60 border border-emerald-400/40 hover:border-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.2)] active:scale-[0.99] transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
              </span>
              <span className="text-[11px] font-black text-emerald-300 truncate">
                Latest Payouts • Verified On-Chain Proofs
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-black bg-emerald-400 group-hover:bg-emerald-300 px-2.5 py-1 rounded-lg shrink-0 shadow">
              Payout Channel <ExternalLink className="w-3 h-3" />
            </span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="relative z-10 flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
          {/* 2. DOPAMINE HERO VAULT & PROGRESS */}
          <div className="relative rounded-3xl p-4 bg-gradient-to-br from-[#23091f] via-[#140618] to-[#0a0411] border border-amber-400/40 shadow-[0_0_35px_rgba(245,158,11,0.18)] overflow-hidden">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black bg-gradient-to-r from-amber-500/25 to-rose-500/25 text-amber-200 border border-amber-400/40 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> {motivationMessage}
              </span>
              {stats.availableToClaimCount > 0 && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-400 text-black animate-bounce shadow-[0_0_12px_rgba(16,185,129,0.8)]">
                  {stats.availableToClaimCount} UNLOCKED!
                </span>
              )}
            </div>

            {/* Chunky 3D Stat Counters */}
            <div className="grid grid-cols-2 gap-2.5 mb-3.5">
              <div className="rounded-2xl p-3 bg-black/50 border border-emerald-500/30 shadow-inner">
                <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-black flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Valid Friends
                </div>
                <div className="text-2xl font-black text-white mt-0.5 flex items-baseline gap-1.5">
                  {stats.validReferrals}
                  <span className="text-[10px] font-bold text-amber-300/80">
                    +{stats.pendingReferrals + stats.joinedReferrals} pending
                  </span>
                </div>
              </div>

              <div className="rounded-2xl p-3 bg-black/50 border border-amber-500/30 shadow-inner">
                <div className="text-[10px] uppercase tracking-wider text-amber-300 font-black flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5" /> GRAM Earned
                </div>
                <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-emerald-300 mt-0.5 drop-shadow-[0_0_14px_rgba(251,191,36,0.5)]">
                  {Number(stats.totalRewardsEarnedGram || 0).toFixed(2)}
                </div>
              </div>
            </div>

            {/* Neon Animated Progress Bar */}
            {nextMilestone && (
              <div className="space-y-1.5 bg-black/35 p-3 rounded-2xl border border-white/10">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-extrabold">
                    Next Target: <span className="text-amber-300">{nextMilestone.targetReferrals} Valid</span>
                  </span>
                  <span className="font-black text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-lg border border-emerald-500/30">
                    +{Number(nextMilestone.rewardGram).toFixed(2)} GRAM
                  </span>
                </div>
                <div className="w-full h-3.5 rounded-full bg-[#06030a] border border-white/15 overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all duration-700 shadow-[0_0_16px_rgba(251,191,36,0.9)]"
                    style={{ width: `${Math.max(progressPct, stats.validReferrals > 0 ? 7 : 0)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-300 font-bold">
                  <span>{stats.validReferrals} / {nextMilestone.targetReferrals} Verified Referrals</span>
                  <span className="text-amber-300">{progressPct}%</span>
                </div>
              </div>
            )}
          </div>

          {/* 3. STRICT QUALIFICATION RULE BANNER */}
          <div className="rounded-2xl p-3 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-purple-500/15 border border-amber-400/50 flex items-start gap-2.5 shadow-lg">
            <div className="w-7 h-7 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shrink-0 mt-0.5">
              <Megaphone className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <p className="text-xs font-black text-amber-200 leading-snug">
                {campaign.requirementBanner}
              </p>
              <p className="text-[10px] text-slate-300 mt-1 font-semibold">
                Only genuinely new users who complete {campaign.minQualifyingTasks} Promoter tasks count!
              </p>
            </div>
          </div>

          {/* 4. 3D INVITE LINK & TACTILE SHARE CTA */}
          <div className="rounded-2xl p-3.5 bg-[#11081b] border border-purple-500/40 space-y-2.5 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-purple-300">
                ⚡ Your Referral Rush Link
              </span>
              <span className="text-[10px] font-bold text-emerald-300">Up to 5.00 GRAM</span>
            </div>
            <div className="flex items-center gap-2 bg-black/60 border border-white/15 rounded-xl px-3 py-2">
              <span className="text-[11px] font-mono text-cyan-300 truncate flex-1 select-all">
                {inviteLink}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer active:scale-95 transition-all shrink-0 shadow"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <button
              type="button"
              onClick={handleShareLink}
              className="w-full py-3 rounded-2xl font-black text-xs uppercase tracking-wider text-white flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(245,158,11,0.35)] active:translate-y-0.5 transition-all cursor-pointer border-b-4 border-rose-700"
              style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #f43f5e 100%)' }}
            >
              <Share2 className="w-4 h-4" /> Invite Friends &amp; Win GRAM
            </button>
          </div>

          {/* 5. SUB-TABS */}
          <div className="grid grid-cols-3 bg-[#100719] p-1 rounded-2xl border border-white/10 gap-1">
            <button
              type="button"
              onClick={() => setActiveSubTab('milestones')}
              className={`py-2 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                activeSubTab === 'milestones'
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-black shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              🏆 Rewards ({milestones.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('friends')}
              className={`py-2 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                activeSubTab === 'friends'
                  ? 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              👥 Friends ({referralHistory.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('payouts')}
              className={`py-2 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                activeSubTab === 'payouts'
                  ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-black shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              💸 Claims ({payoutHistory.length})
            </button>
          </div>

          {/* MILESTONE REWARD CARDS */}
          {activeSubTab === 'milestones' && (
            <div className="space-y-2.5 pb-4">
              {milestones.map((ms) => {
                const isAvailable = ms.status === 'AVAILABLE';
                const isLocked = ms.status === 'LOCKED';
                const isClaimed = !isAvailable && !isLocked;

                return (
                  <div
                    key={ms.id}
                    className={`rounded-2xl p-3.5 border transition-all ${
                      isAvailable
                        ? 'bg-gradient-to-r from-emerald-950/80 via-[#09241b] to-[#0a1824] border-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.3)]'
                        : isClaimed
                          ? 'bg-[#0c111d] border-cyan-500/40'
                          : 'bg-[#100818] border-white/10 hover:border-amber-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border ${
                            isAvailable
                              ? 'bg-emerald-500/25 border-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                              : isClaimed
                                ? 'bg-cyan-500/15 border-cyan-400/40'
                                : 'bg-white/5 border-white/10'
                          }`}
                        >
                          {ms.badge || '🎁'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-black text-white">
                              {ms.targetReferrals} Valid Friends
                            </span>
                            {ms.title && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-200 border border-amber-500/30 font-extrabold">
                                {ms.title}
                              </span>
                            )}
                          </div>
                          <div className="text-base font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-300 mt-0.5 drop-shadow">
                            +{Number(ms.rewardGram).toFixed(2)} GRAM
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isAvailable ? (
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('medium');
                              setClaimMilestone(ms);
                              setWalletError(null);
                            }}
                            className="px-4 py-2.5 rounded-xl text-xs font-black uppercase text-black bg-gradient-to-b from-emerald-300 to-emerald-500 border-b-4 border-emerald-700 shadow-[0_0_20px_rgba(16,185,129,0.6)] active:translate-y-0.5 transition-all cursor-pointer flex items-center gap-1"
                          >
                            CLAIM <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        ) : isLocked ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold text-slate-300 bg-white/5 border border-white/10">
                            <Lock className="w-3 h-3 text-amber-400" /> {ms.remainingToUnlock} left
                          </span>
                        ) : (
                          renderPayoutStatusBadge(ms.status)
                        )}
                      </div>
                    </div>

                    {isLocked && (
                      <div className="mt-2.5">
                        <div className="w-full h-1.5 rounded-full bg-black/60 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-500"
                            style={{ width: `${ms.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* REFERRAL HISTORY */}
          {activeSubTab === 'friends' && (
            <div className="space-y-2.5 pb-4">
              {referralHistory.length === 0 ? (
                <div className="rounded-2xl p-6 bg-[#100818] border border-white/10 text-center space-y-2">
                  <Users className="w-8 h-8 text-rose-400 mx-auto" />
                  <div className="text-sm font-black text-white">No Friends Invited Yet</div>
                  <p className="text-xs text-slate-400">
                    Share your Referral Rush link. Only new friends who complete {campaign.minQualifyingTasks} Promoter tasks become Valid!
                  </p>
                </div>
              ) : (
                referralHistory.map((ref) => (
                  <div
                    key={ref.id}
                    className="rounded-2xl p-3 bg-[#100818] border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-white truncate">
                          {ref.name}
                        </span>
                        {ref.username && (
                          <span className="text-[10px] text-slate-400 font-mono truncate">
                            @{ref.username}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
                        <span>
                          Promoter Tasks: <strong className="text-cyan-300">{ref.completedTasksCount}/{ref.requiredTasksCount}</strong>
                        </span>
                        <span>•</span>
                        <span>{new Date(ref.joinedAt).toLocaleDateString()}</span>
                      </div>
                      {ref.rejectionReason && (
                        <div className="text-[10px] text-red-400 mt-1 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 shrink-0" /> {ref.rejectionReason}
                        </div>
                      )}
                    </div>
                    <div className="shrink-0">{renderStatusBadge(ref.status)}</div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* PAYOUT CLAIMS HISTORY */}
          {activeSubTab === 'payouts' && (
            <div className="space-y-2.5 pb-4">
              {payoutHistory.length === 0 ? (
                <div className="rounded-2xl p-6 bg-[#100818] border border-white/10 text-center space-y-2">
                  <Gift className="w-8 h-8 text-amber-400 mx-auto" />
                  <div className="text-sm font-black text-white">No Claims Submitted Yet</div>
                  <p className="text-xs text-slate-400">
                    Reach 5 valid referrals to unlock your first GRAM reward claim!
                  </p>
                </div>
              ) : (
                payoutHistory.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl p-3.5 bg-[#100818] border border-white/10 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-black text-white">
                          {p.milestoneTarget} Valid Referrals Milestone
                        </div>
                        <div className="text-sm font-black text-amber-300">
                          {Number(p.rewardGram).toFixed(2)} GRAM
                        </div>
                      </div>
                      {renderPayoutStatusBadge(p.status)}
                    </div>
                    <div className="text-[10px] text-slate-400 bg-black/50 rounded-xl p-2 font-mono break-all">
                      <div>Method: <span className="text-cyan-300">{p.payoutMethod === 'USDT_BEP20' ? 'USDT (BEP20 / BSC)' : 'GRAM Wallet'}</span></div>
                      <div className="mt-0.5">Wallet: <span className="text-slate-200">{p.walletAddress}</span></div>
                      <div className="mt-0.5">Submitted: {new Date(p.submittedAt).toLocaleString()}</div>
                      {p.txHash && <div className="mt-0.5 text-emerald-300">TX: {p.txHash}</div>}
                      {p.adminNote && <div className="mt-0.5 text-amber-300">Note: {p.adminNote}</div>}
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
              className="w-full max-w-md rounded-3xl bg-[#13091f] border border-amber-400/50 p-5 space-y-4 shadow-[0_0_50px_rgba(245,158,11,0.3)]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-amber-400" /> Claim Milestone Reward
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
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
                    onClick={() => {
                      setPayoutMethod('USDT_BEP20');
                      setWalletError(null);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      payoutMethod === 'USDT_BEP20'
                        ? 'bg-amber-500/20 border-amber-400 text-white shadow-md'
                        : 'bg-black/40 border-white/10 text-slate-400 hover:border-white/30'
                    }`}
                  >
                    <div className="text-xs font-black">USDT (BEP20)</div>
                    <div className="text-[10px] opacity-75">BNB Smart Chain</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPayoutMethod('GRAM_TON');
                      setWalletError(null);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      payoutMethod === 'GRAM_TON'
                        ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-md'
                        : 'bg-black/40 border-white/10 text-slate-400 hover:border-white/30'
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
                  onChange={(e) => {
                    setWalletAddress(e.target.value);
                    setWalletError(null);
                  }}
                  placeholder={
                    payoutMethod === 'USDT_BEP20'
                      ? '0x742d35Cc6634C0532925a3b844Bc454e4438f44e'
                      : 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6'
                  }
                  className="w-full px-3.5 py-3 rounded-xl bg-black/60 border border-white/15 focus:border-amber-400 outline-none text-xs font-mono text-white placeholder:text-slate-600"
                />
                {walletError && (
                  <p className="text-[11px] text-red-400 font-bold flex items-start gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {walletError}
                  </p>
                )}
              </div>

              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-2.5 text-[10px] text-amber-200 leading-relaxed">
                Your claim will be sent to the Referral Campaign Review Queue. Rewards are processed after Admin verification.
              </div>

              <button
                type="submit"
                disabled={submittingClaim}
                className="w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider text-black bg-gradient-to-b from-emerald-300 to-emerald-500 border-b-4 border-emerald-700 shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {submittingClaim ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Submitting Claim...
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
