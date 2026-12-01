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
  Info,
} from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { getActiveTelegramId } from '../services/telegram';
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
        confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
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

  const renderPayoutStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            <CheckCircle2 className="w-3 h-3" /> Paid
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
            <ShieldCheck className="w-3 h-3" /> Approved
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-red-500/20 text-red-300 border border-red-500/40">
            <XCircle className="w-3 h-3" /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
            <Clock className="w-3 h-3" /> Pending Review
          </span>
        );
    }
  };

  const nextTarget = nextMilestone?.targetReferrals || 5;
  const progressPct = Math.min(100, Math.floor((stats.validReferrals / nextTarget) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-0 sm:p-4 overflow-hidden">
      <div className="relative w-full max-w-[480px] h-[100dvh] sm:h-[90dvh] bg-[#07030e] sm:rounded-3xl border-0 sm:border sm:border-amber-500/30 shadow-[0_0_80px_rgba(245,158,11,0.25)] flex flex-col overflow-hidden text-white">
        {/* Ambient Top Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-48 bg-gradient-to-b from-amber-500/25 via-pink-500/15 to-transparent blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between px-4 pt-4 pb-3 border-b border-white/10 bg-[#0b0516]/90 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-pink-500 flex items-center justify-center shadow-lg shadow-amber-500/30 animate-pulse">
              <Flame className="w-5 h-5 text-white fill-white/80" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-black tracking-wide uppercase text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-pink-400">
                  {campaign.name}
                </h2>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  LIVE
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold">{campaign.tagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={loadCampaign}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition-colors cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-slate-300 hover:text-red-300 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="relative z-10 flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* Hero Stats & Animated Progress Card */}
          <div className="relative rounded-2xl p-4 bg-gradient-to-br from-[#160b2e] via-[#100720] to-[#0a0414] border border-amber-500/30 shadow-[0_0_30px_rgba(245,158,11,0.12)] overflow-hidden">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-300 border border-amber-400/30">
                <Sparkles className="w-3 h-3" /> {motivationMessage}
              </span>
              {stats.availableToClaimCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500 text-black animate-bounce">
                  {stats.availableToClaimCount} READY!
                </span>
              )}
            </div>

            {/* Two Big Counters */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-black/40 border border-white/10 rounded-xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Valid Referrals
                </div>
                <div className="text-2xl font-black text-white mt-0.5 flex items-baseline gap-1.5">
                  {stats.validReferrals}
                  <span className="text-[11px] font-bold text-slate-400">
                    ({stats.pendingReferrals + stats.joinedReferrals} pending)
                  </span>
                </div>
              </div>

              <div className="bg-black/40 border border-white/10 rounded-xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" /> GRAM Earned
                </div>
                <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-400 mt-0.5 drop-shadow-[0_0_12px_rgba(251,191,36,0.4)]">
                  {Number(stats.totalRewardsEarnedGram || 0).toFixed(2)}
                </div>
              </div>
            </div>

            {/* Next Milestone Progress Bar */}
            {nextMilestone && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-bold">
                    Next Milestone: <span className="text-amber-300">{nextMilestone.targetReferrals} Valid Friends</span>
                  </span>
                  <span className="font-black text-emerald-300">
                    +{Number(nextMilestone.rewardGram).toFixed(2)} GRAM
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-black/60 border border-white/10 overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-400 transition-all duration-700 shadow-[0_0_12px_rgba(245,158,11,0.8)]"
                    style={{ width: `${Math.max(progressPct, stats.validReferrals > 0 ? 6 : 0)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                  <span>{stats.validReferrals} / {nextMilestone.targetReferrals} verified</span>
                  <span>{progressPct}%</span>
                </div>
              </div>
            )}
          </div>

          {/* Mandatory Qualification Requirement Banner */}
          <div className="rounded-2xl p-3.5 bg-gradient-to-r from-amber-950/50 via-orange-950/40 to-pink-950/40 border border-amber-400/40 flex items-start gap-2.5 shadow-lg">
            <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-extrabold text-amber-200 leading-snug">
                {campaign.requirementBanner}
              </p>
              <p className="text-[10px] text-slate-300 mt-1 leading-relaxed">
                1. Share your unique link below • 2. Friend joins Tesla Mining • 3. Friend completes {campaign.minQualifyingTasks} Promoter tasks • 4. Claim GRAM or USDT!
              </p>
            </div>
          </div>

          {/* Invite Link & Share Box */}
          <div className="rounded-2xl p-3.5 bg-[#0e081d] border border-purple-500/30 space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-purple-300">
              Your Referral Rush Invite Link
            </div>
            <div className="flex items-center gap-2 bg-black/50 border border-white/10 rounded-xl px-3 py-2">
              <span className="text-[11px] font-mono text-cyan-300 truncate flex-1 select-all">
                {inviteLink}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-2.5 py-1.5 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 border border-purple-400/40 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer active:scale-95 transition-all shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <button
              type="button"
              onClick={handleShareLink}
              className="w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider text-white flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-95 transition-all cursor-pointer border border-amber-300/40"
              style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #ec4899 100%)' }}
            >
              <Share2 className="w-4 h-4" /> Share Invite Link &amp; Earn GRAM
            </button>
          </div>

          {/* Sub-Tabs */}
          <div className="grid grid-cols-3 bg-[#0d0719] p-1 rounded-2xl border border-white/10 gap-1">
            <button
              type="button"
              onClick={() => setActiveSubTab('milestones')}
              className={`py-2 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                activeSubTab === 'milestones'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black shadow-md'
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
                  ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-md'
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
                  ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-black shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              💸 Claims ({payoutHistory.length})
            </button>
          </div>

          {/* SUB-TAB 1: MILESTONE REWARD CARDS */}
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
                        ? 'bg-gradient-to-r from-emerald-950/60 via-[#0d1f1a] to-[#0a131f] border-emerald-400/60 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                        : isClaimed
                          ? 'bg-[#0b0e18] border-cyan-500/30'
                          : 'bg-[#0c0816] border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 border ${
                            isAvailable
                              ? 'bg-emerald-500/20 border-emerald-400/50'
                              : isClaimed
                                ? 'bg-cyan-500/15 border-cyan-400/40'
                                : 'bg-white/5 border-white/10 opacity-80'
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
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-slate-300 font-bold">
                                {ms.title}
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-400 mt-0.5">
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
                            className="px-4 py-2 rounded-xl text-xs font-black uppercase text-black bg-gradient-to-r from-emerald-400 to-green-400 hover:from-emerald-300 hover:to-green-300 shadow-[0_0_15px_rgba(16,185,129,0.5)] active:scale-95 transition-all cursor-pointer flex items-center gap-1"
                          >
                            CLAIM <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        ) : isLocked ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold text-slate-400 bg-white/5 border border-white/10">
                            <Lock className="w-3 h-3" /> {ms.remainingToUnlock} left
                          </span>
                        ) : (
                          renderPayoutStatusBadge(ms.status)
                        )}
                      </div>
                    </div>

                    {/* Progress Bar inside Locked Card */}
                    {isLocked && (
                      <div className="mt-2.5">
                        <div className="w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-pink-500 transition-all duration-500"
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

          {/* SUB-TAB 2: REFERRAL HISTORY */}
          {activeSubTab === 'friends' && (
            <div className="space-y-2.5 pb-4">
              {referralHistory.length === 0 ? (
                <div className="rounded-2xl p-6 bg-[#0d0818] border border-white/10 text-center space-y-2">
                  <Users className="w-8 h-8 text-purple-400 mx-auto" />
                  <div className="text-sm font-black text-white">No Friends Invited Yet</div>
                  <p className="text-xs text-slate-400">
                    Share your Referral Rush link. When friends join and complete {campaign.minQualifyingTasks} Promoter tasks, they become Valid!
                  </p>
                </div>
              ) : (
                referralHistory.map((ref) => (
                  <div
                    key={ref.id}
                    className="rounded-2xl p-3 bg-[#0d0818] border border-white/10 flex items-center justify-between gap-3"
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

          {/* SUB-TAB 3: PAYOUT CLAIMS HISTORY */}
          {activeSubTab === 'payouts' && (
            <div className="space-y-2.5 pb-4">
              {payoutHistory.length === 0 ? (
                <div className="rounded-2xl p-6 bg-[#0d0818] border border-white/10 text-center space-y-2">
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
                    className="rounded-2xl p-3.5 bg-[#0d0818] border border-white/10 space-y-2"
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
                    <div className="text-[10px] text-slate-400 bg-black/40 rounded-xl p-2 font-mono break-all">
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
              className="w-full max-w-md rounded-3xl bg-[#100920] border border-amber-400/40 p-5 space-y-4 shadow-[0_0_50px_rgba(245,158,11,0.3)]"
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

              {/* Payout Method Selector */}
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

              {/* Wallet Input */}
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
                className="w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider text-black bg-gradient-to-r from-emerald-400 to-green-400 hover:from-emerald-300 hover:to-green-300 shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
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
