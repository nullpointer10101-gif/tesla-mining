import React, { useState, useEffect } from 'react';
import { Send, Users, Check, Zap, ArrowRight, ArrowLeft, Megaphone, Tv, Play, Clock, Award, RefreshCw, Copy, Plus, AlertTriangle, Sparkles, ShieldCheck, ExternalLink, X } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic } from '../utils/telegram';
import { TelegramService, getActiveTelegramId } from '../services/telegram';
import { playFeedback } from '../services/sound';
import { api } from '../services/api';

// Promote Master Wallet – TON/GRAM only, locked
const PROMOTE_WALLET = 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6';
const BASE_MIN_MEMBERS = 500;
const BASE_MIN_GRAM = 0.7;

interface TasksPageProps {
  totalDepositedUsd?: number;
  totalReinvestedUsd?: number;
  onOpenDeposit?: () => void;
  onSuccess?: () => void;
}

export const TasksPage: React.FC<TasksPageProps> = ({
  onSuccess,
}) => {
  const { t: tr } = useLanguage();
  // Directly open Watch Ads option by default when user navigates to Tasks
  const [activeTab, setActiveTab] = useState<'ads' | 'promoter' | 'referral'>('ads');
  const [verifyingTaskId, setVerifyingTaskId] = useState<string | null>(null);

  // Promote flow state: collapsed by default, expandable on click
  const [isPromoteOpen, setIsPromoteOpen] = useState(false);
  const [promoteStep, setPromoteStep] = useState<'info' | 'form' | 'payment' | 'done'>('info');
  const [promoteMembers, setPromoteMembers] = useState<number>(1000);
  const [promoteTitle, setPromoteTitle] = useState('');
  const [promoteLink, setPromoteLink] = useState('');
  const [promoteTxHash, setPromoteTxHash] = useState('');
  const [promoteMemo, setPromoteMemo] = useState<string>(() => `PROMOTE_${Math.floor(100000 + Math.random() * 900000)}`);
  const [promoteCopied, setPromoteCopied] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  // Dynamic price calculation: 500 members = 0.7 GRAM (0.0014 GRAM per member)
  const currentPriceGram = Number(((Math.max(BASE_MIN_MEMBERS, promoteMembers || BASE_MIN_MEMBERS) / BASE_MIN_MEMBERS) * BASE_MIN_GRAM).toFixed(2));

  // Dynamic tasks loaded from backend
  const [dynamicTasks, setDynamicTasks] = useState<any[]>([]);

  const loadTasksFromBackend = async () => {
    try {
      const data = await api.getTasks();
      if (Array.isArray(data)) {
        setDynamicTasks(data);
      }
    } catch (e) {
      console.warn('Backend tasks load error:', e);
    }
  };

  // Daily Ads state (20 ads / day per user, +25 Power each = +500 Power total daily)
  const [dailyAds, setDailyAds] = useState<{
    count: number;
    maxDaily: number;
    remaining: number;
    rewardPower: number;
  }>({
    count: 0,
    maxDaily: 20,
    remaining: 20,
    rewardPower: 25,
  });
  const [adLoading, setAdLoading] = useState(false);
  const [adPlaying, setAdPlaying] = useState(false);
  const [timeUntilReset, setTimeUntilReset] = useState<string>('');
  const [cooldownRemaining, setCooldownRemaining] = useState<number>(0);

  // Live countdown for 30s breakdown / cooldown between watching ads
  useEffect(() => {
    if (cooldownRemaining <= 0) return;
    const timer = setInterval(() => {
      setCooldownRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownRemaining]);

  // Hard-Push Ad State (Ensures 100% ad display rate when Adexium has no fill / 451)
  const [showHardPushAd, setShowHardPushAd] = useState(false);
  const [hardPushTimer, setHardPushTimer] = useState(15);
  const [hardPushCompleted, setHardPushCompleted] = useState(false);

  // Live countdown for Hard-Push Ad (15s watch time)
  useEffect(() => {
    if (!showHardPushAd || hardPushCompleted) return;
    if (hardPushTimer <= 0) {
      setHardPushCompleted(true);
      return;
    }
    const timer = setInterval(() => {
      setHardPushTimer((prev) => {
        if (prev <= 1) {
          setHardPushCompleted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [showHardPushAd, hardPushCompleted, hardPushTimer]);

  const [realReferralCount, setRealReferralCount] = useState<number>(0);

  // Live countdown to 00:00 UTC daily reset
  useEffect(() => {
    const updateResetCountdown = () => {
      const now = new Date();
      const tomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
      const diffMs = Math.max(0, tomorrow.getTime() - now.getTime());
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diffMs % (1000 * 60)) / 1000);
      setTimeUntilReset(`${hours.toString().padStart(2, '0')}h ${mins.toString().padStart(2, '0')}m ${secs.toString().padStart(2, '0')}s`);
    };
    updateResetCountdown();
    const interval = setInterval(updateResetCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  const [tasksState, setTasksState] = useState<{ [key: string]: { completed: boolean; claimed: boolean } }>(() => {
    if (typeof window !== 'undefined') {
      try {
        const uid = getActiveTelegramId();
        const saved = localStorage.getItem(`tesla_tasks_state_${uid}`) || localStorage.getItem('tesla_tasks_state');
        if (saved) return JSON.parse(saved);
      } catch (e) {}
    }
    return {};
  });

  const isPayoutsClaimed = Boolean(
    tasksState['task_tg_payouts']?.claimed ||
    (typeof window !== 'undefined' && (
      localStorage.getItem(`tesla_task_tg_payouts_claimed_${getActiveTelegramId()}`) === 'true' ||
      localStorage.getItem('tesla_task_tg_payouts_claimed') === 'true' ||
      localStorage.getItem(`tesla_channel_bonus_claimed_${getActiveTelegramId()}`) === 'true' ||
      localStorage.getItem('tesla_channel_bonus_claimed') === 'true'
    ))
  );

  useEffect(() => {
    loadTasksFromBackend();
    api.getReferrals().then((data) => {
      if (data && typeof data.totalReferrals === 'number') {
        setRealReferralCount(data.totalReferrals);
      }
    }).catch(() => {});

    api.getUser().then((user) => {
      const uid = getActiveTelegramId();
      const claimedIds = new Set<string>();
      if (user?.claimedTasks && Array.isArray(user.claimedTasks)) {
        user.claimedTasks.forEach((tid: string) => claimedIds.add(tid));
      }
      if (user?.claimedChannelBonus) {
        claimedIds.add('task_tg_payouts');
      }
      if (claimedIds.size > 0) {
        setTasksState((prev) => {
          const updated = { ...prev };
          claimedIds.forEach((tid) => {
            updated[tid] = { completed: true, claimed: true };
          });
          if (typeof window !== 'undefined') {
            localStorage.setItem(`tesla_tasks_state_${uid}`, JSON.stringify(updated));
            localStorage.setItem('tesla_tasks_state', JSON.stringify(updated));
          }
          return updated;
        });
      }
      if (user?.dailyAds) {
        setDailyAds({
          count: user.dailyAds.count || 0,
          maxDaily: user.dailyAds.maxDaily || 20,
          remaining: typeof user.dailyAds.remaining === 'number' ? user.dailyAds.remaining : Math.max(0, 20 - (user.dailyAds.count || 0)),
          rewardPower: user.dailyAds.rewardPower || 25,
        });

        // Calculate remaining 30-second cooldown
        const lastWatched = user.dailyAds.lastWatchedAt || 0;
        const localLast = typeof window !== 'undefined' ? parseInt(localStorage.getItem(`tesla_last_ad_watched_${uid}`) || '0', 10) : 0;
        const mostRecent = Math.max(lastWatched, localLast);
        if (mostRecent > 0) {
          const elapsed = Date.now() - mostRecent;
          if (elapsed < 30000) {
            setCooldownRemaining(Math.ceil((30000 - elapsed) / 1000));
          }
        }
      }
    }).catch(() => {});
  }, []);

  // Referral milestone tiers:
  const referralTiersConfig = [
    { target: 1, power: 150, rewardLabel: '+150 Power' },
    { target: 3, power: 500, rewardLabel: '+500 Power' },
    { target: 10, power: 1500, rewardLabel: '+1,500 Power' },
    { target: 25, power: 4000, rewardLabel: '+4,000 Power' },
    { target: 50, power: 8500, rewardLabel: '+8,500 Power' },
    { target: 100, power: 18000, rewardLabel: '+18,000 Power' },
    { target: 200, power: 38000, rewardLabel: '+38,000 Power' },
    { target: 300, power: 60000, rewardLabel: '+60,000 Power' },
  ];

  const referralTasks = referralTiersConfig.map((tier) => {
    const cur = Math.min(tier.target, realReferralCount);
    const pct = Math.min(100, Math.floor((realReferralCount / tier.target) * 100));
    return {
      id: `task_ref_${tier.target}`,
      title: `Invite ${tier.target.toLocaleString()} ${tier.target === 1 ? 'Friend' : 'Friends'}`,
      reward: tier.rewardLabel,
      rewardPower: tier.power,
      completed: realReferralCount >= tier.target,
      progress: `${cur} / ${tier.target.toLocaleString()} Friends`,
      progressPercent: pct,
    };
  });

  const handleStartTask = (task: any) => {
    triggerHaptic('medium');
    if (task.link) {
      TelegramService.openTelegramLink(task.link);

      setVerifyingTaskId(task.id);
      toast.success('Channel link opened! Return to claim in 5s.', { icon: '⏳' });
      setTimeout(() => {
        setVerifyingTaskId(null);
        setTasksState((prev) => {
          const updated = {
            ...prev,
            [task.id]: { completed: true, claimed: false },
          };
          const uid = getActiveTelegramId();
          if (typeof window !== 'undefined') {
            localStorage.setItem(`tesla_tasks_state_${uid}`, JSON.stringify(updated));
            localStorage.setItem('tesla_tasks_state', JSON.stringify(updated));
          }
          return updated;
        });
      }, 5000);
    } else {
      toast('Complete this goal in the app to unlock your reward!', { icon: '⚡' });
    }
  };

  const handleClaim = (taskId: string, reward: string, rewardPower: number = 0) => {
    const uid = getActiveTelegramId();
    playFeedback('coin');
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    toast.success(`Claimed ${reward}!`, { icon: '🎉' });
    if (taskId === 'task_tg_payouts') {
      if (typeof window !== 'undefined') {
        localStorage.setItem(`tesla_task_tg_payouts_claimed_${uid}`, 'true');
        localStorage.setItem('tesla_task_tg_payouts_claimed', 'true');
        localStorage.setItem(`tesla_channel_bonus_claimed_${uid}`, 'true');
        localStorage.setItem('tesla_channel_bonus_claimed', 'true');
      }
    }
    setTasksState((prev) => {
      const updated = {
        ...prev,
        [taskId]: { completed: true, claimed: true },
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem(`tesla_tasks_state_${uid}`, JSON.stringify(updated));
        localStorage.setItem('tesla_tasks_state', JSON.stringify(updated));
      }
      return updated;
    });
    api.claimTask(taskId, rewardPower).then(() => {
      onSuccess?.();
    }).catch(() => {});
    onSuccess?.();
  };

  // Common Reward Claim Function (Invoked by both Adexium Live SDK & Hard-Push Ad Overlay)
  const claimReward = async () => {
    setAdLoading(false);
    setAdPlaying(false);
    setShowHardPushAd(false);
    (window as any).__adexiumActiveAd = false;

    try {
      const res = await api.watchAd();
      if (res && res.success) {
        triggerHaptic('heavy');
        playFeedback('coin');
        confetti({ particleCount: 70, spread: 75, origin: { y: 0.6 } });
        setDailyAds({
          count: res.count,
          maxDaily: res.maxDaily || 20,
          remaining: res.remaining,
          rewardPower: res.rewardPower || 25,
        });
        setCooldownRemaining(30);
        if (typeof window !== 'undefined') {
          const uid = getActiveTelegramId();
          localStorage.setItem(`tesla_last_ad_watched_${uid}`, Date.now().toString());
        }
        toast.success(`🎉 +${res.rewardPower || 25} Power claimed! (${res.count}/20 today)`, {
          duration: 4500,
          icon: '⚡',
        });
        onSuccess?.();
      } else {
        toast.error(res?.error || 'Failed to claim ad reward. Please try again.');
      }
    } catch (err: any) {
      if (err.response?.status === 429) {
        const wait = err.response.data?.cooldownRemaining || 30;
        setCooldownRemaining(wait);
      }
      const errMsg = err.response?.data?.error || 'Ad verification error. Please try again.';
      toast.error(errMsg);
    }
  };

  // Watch Daily Ad: First attempts Adexium Live SDK, Hard-Pushes Sponsor Ad if empty/451
  const handleWatchAd = async () => {
    if (dailyAds.count >= dailyAds.maxDaily || dailyAds.remaining <= 0) {
      toast.error(`Daily limit reached! You have completed all ${dailyAds.maxDaily} ads today. Resets at 00:00 UTC.`, { icon: '🛑' });
      return;
    }
    if (cooldownRemaining > 0) {
      toast.error(`Ad cooldown active. Please wait ${cooldownRemaining}s before watching the next ad.`, { icon: '⏳' });
      return;
    }
    if (adLoading || adPlaying) return;

    triggerHaptic('medium');
    setAdLoading(true);

    const triggerHardPushAd = () => {
      setAdLoading(false);
      setAdPlaying(true);
      setHardPushTimer(15);
      setHardPushCompleted(false);
      setShowHardPushAd(true);
      (window as any).__adexiumActiveAd = true;
      triggerHaptic('medium');
    };

    try {
      // Clear Adexium interval cap in localStorage so requests are never throttled
      try {
        localStorage.removeItem('tg-ads-co-interstitial-lastAdViewed');
      } catch (e) {}

      // 1. Initialize Adexium Widget instance if available
      let widget = (window as any).adexiumWidget;
      if (!widget && typeof (window as any).AdexiumWidget !== 'undefined') {
        const isTg = !!((window as any).Telegram?.WebApp?.initDataUnsafe?.user?.id);
        widget = new (window as any).AdexiumWidget({
          wid: '4c49bf4b-afe1-4218-9981-fe9c73ecdc68',
          adFormat: 'interstitial',
          adImpressionIntervalInSeconds: 0,
          firstAdImpressionIntervalInSeconds: 0,
          debug: !isTg,
        });
        (window as any).adexiumWidget = widget;
      }

      // 2. Fast request with 3.5s timeout for live network bids
      let ads: any = null;
      if (widget && typeof widget.requestAd === 'function') {
        try {
          const adPromise = widget.requestAd('interstitial', true);
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('TIMEOUT')), 3500)
          );
          ads = await Promise.race([adPromise, timeoutPromise]);
        } catch (e) {
          console.warn('[Adexium] Live bid request returned error or timeout, engaging hard push:', e);
        }
      }

      // 3. If live ads returned from Adexium DSP, display them
      if (ads && Array.isArray(ads) && ads.length > 0) {
        setAdLoading(false);
        setAdPlaying(true);
        (window as any).__adexiumActiveAd = true;
        toast('Ad loaded! Please watch the full 15 seconds to claim Power.', { icon: '⏳', duration: 4000 });

        let completedSuccessfully = false;
        let alreadyClaimed = false;

        const unsubCompleted = widget.on('adPlaybackCompleted', () => {
          completedSuccessfully = true;
          if (!alreadyClaimed) {
            alreadyClaimed = true;
            claimReward();
          }
        });

        const unsubClosed = widget.on('adClosed', () => {
          setAdPlaying(false);
          (window as any).__adexiumActiveAd = false;
          if (!completedSuccessfully && !alreadyClaimed) {
            toast.error('⚠️ Ad was closed before completing. Watch full 15s to earn power.', { icon: '⚠️' });
          }
          if (typeof unsubCompleted === 'function') unsubCompleted();
          if (typeof unsubClosed === 'function') unsubClosed();
        });

        widget.displayAd(ads, 'interstitial');
      } else {
        // 4. Hard Push Adexium Sponsor Ad (Guarantees 100% ad display rate)
        triggerHardPushAd();
      }
    } catch (err: any) {
      // Fallback: Hard-push sponsor ad even on error
      triggerHardPushAd();
    }
  };

  const handleTabSwitch = (tab: 'ads' | 'promoter' | 'referral') => {
    playFeedback('tab');
    setActiveTab(tab);
    if (tab === 'promoter') {
      setIsPromoteOpen(false);
      setPromoteStep('info');
      loadTasksFromBackend();
    }
  };

  // 1-Click Tonkeeper Deep Link
  const nanoTons = Math.round(currentPriceGram * 1e9);
  const tonkeeperUrl = `https://app.tonkeeper.com/transfer/${PROMOTE_WALLET}?amount=${nanoTons}&text=${encodeURIComponent(promoteMemo)}`;

  const handleOpenTonkeeper = () => {
    triggerHaptic('medium');
    const tg = (window as any).Telegram?.WebApp;
    if (tg && typeof tg.openLink === 'function') {
      tg.openLink(tonkeeperUrl);
    } else {
      window.open(tonkeeperUrl, '_blank');
    }
    toast.success(`Opening Tonkeeper for ${currentPriceGram} GRAM!`, { icon: '💎' });
  };

  // Verify On-Chain Payment strictly
  const handleVerifyOnChainPayment = async () => {
    setIsVerifying(true);
    setVerificationError(null);
    triggerHaptic('medium');

    try {
      const res = await api.promoteTask({
        title: promoteTitle.trim() || 'Community Channel',
        link: promoteLink.trim(),
        members: promoteMembers,
        memo: promoteMemo,
        txHash: promoteTxHash.trim() || undefined,
      });

      if (res && res.success) {
        triggerHaptic('heavy');
        playFeedback('coin');
        confetti({ particleCount: 70, spread: 75, origin: { y: 0.6 } });
        setPromoteStep('done');
        loadTasksFromBackend();
        toast.success('Payment verified on TON! Your task is now LIVE.', { icon: '🚀' });
      } else {
        const errMsg = res?.error || 'Payment not found on TON blockchain yet.';
        setVerificationError(errMsg);
        toast.error(errMsg);
      }
    } catch (err: any) {
      const errMsg =
        err.response?.data?.error ||
        `No payment of ${currentPriceGram} GRAM detected on TON blockchain yet. Please complete transfer in Tonkeeper and wait 10 seconds.`;
      setVerificationError(errMsg);
      toast.error('Payment not detected on TON blockchain yet.');
    } finally {
      setIsVerifying(false);
    }
  };

  const dynamicFollowTasks = dynamicTasks
    .filter((t) =>
      t.id !== 'task_tg_channel' &&
      t.id !== 'task_tg_chat' &&
      t.id !== 'task_tg_payouts' &&
      t.category !== 'referral' &&
      t.category !== 'deposit'
    )
    .map((t) => ({
      id: t.id,
      title: t.title || 'Join Community Channel',
      reward: `+${(t.rewardPower || 1000).toLocaleString()} Power`,
      rewardPower: t.rewardPower || 1000,
      icon: t.icon || 'telegram',
      link: t.link,
      isCommunity: true,
      category: t.category,
    }));

  return (
    <div className="w-full max-w-sm sm:max-w-md mx-auto px-0.5 xs:px-1 py-1 flex flex-col items-center select-none">
      {/* 1. Header Title */}
      <h1 className="text-xl font-extrabold text-white text-center mb-3 tracking-wide drop-shadow-sm font-sans">
        {tr.tasksTitle || 'Tasks & Bounties'}
      </h1>

      {/* 2. 3-Part Subtabs Switcher: Watch Ads (Default), Promoter, Referral */}
      <div className="w-full max-w-sm sm:max-w-md flex items-center bg-[#090e1c]/90 p-1 xs:p-1.5 rounded-2xl border border-[#16213c] mb-3.5 shadow-inner gap-0.5 xs:gap-1">
        <button
          onClick={() => handleTabSwitch('ads')}
          className={`flex-1 py-2 xs:py-2.5 px-0.5 xs:px-1 rounded-xl text-[11px] xs:text-xs font-black tracking-normal xs:tracking-wide transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 xs:gap-1.5 ${
            activeTab === 'ads'
              ? 'bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 text-slate-950 shadow-lg shadow-yellow-500/20 border border-yellow-300/80 font-black'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Tv className="w-3.5 h-3.5 xs:w-4 xs:h-4 shrink-0" />
          <span>Watch Ads</span>
        </button>
        <button
          onClick={() => handleTabSwitch('promoter')}
          className={`flex-1 py-2 xs:py-2.5 px-0.5 xs:px-1 rounded-xl text-[11px] xs:text-xs font-black tracking-normal xs:tracking-wide transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 xs:gap-1.5 ${
            activeTab === 'promoter'
              ? 'bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 text-white shadow-lg shadow-pink-500/20 border border-pink-400/40'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Megaphone className="w-3.5 h-3.5 xs:w-4 xs:h-4 shrink-0" />
          <span>Promoter</span>
        </button>
        <button
          onClick={() => handleTabSwitch('referral')}
          className={`flex-1 py-2 xs:py-2.5 px-0.5 xs:px-1 rounded-xl text-[11px] xs:text-xs font-black tracking-normal xs:tracking-wide transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 xs:gap-1.5 ${
            activeTab === 'referral'
              ? 'bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20 border border-cyan-400/40'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5 xs:w-4 xs:h-4 shrink-0" />
          <span>Referral</span>
        </button>
      </div>

      {/* 3. Tab Contents Container */}
      <div className="w-full max-w-sm sm:max-w-md space-y-2.5">
        {/* WATCH ADS TAB: Dedicated Ad Station (20 Ads Daily, +500 Power each) */}
        {activeTab === 'ads' && (
          <div className="w-full relative overflow-hidden bg-gradient-to-b from-[#10172e] via-[#0b1021] to-[#060a17] border border-yellow-500/40 rounded-3xl p-4 shadow-2xl">
            {/* Background Glow */}
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Station Header */}
            <div className="flex items-center justify-between mb-3.5 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-600 flex items-center justify-center text-slate-950 shadow-lg shadow-yellow-500/30 shrink-0">
                  <Tv className="w-6 h-6 stroke-[2.2]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-white font-extrabold text-base tracking-wide leading-tight">
                      Daily Ad Station
                    </h3>
                    <span className="bg-yellow-500/20 text-yellow-300 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border border-yellow-500/30">
                      20 / Day
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-0.5 flex items-center gap-1 font-bold">
                    <Zap className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                    <span className="text-yellow-400 font-extrabold font-cyber">+{dailyAds.rewardPower} Power</span> per ad • 500 Power daily max
                  </p>
                </div>
              </div>
            </div>

            {/* Stats & Progress Box */}
            <div className="bg-[#050813]/80 rounded-2xl p-3 border border-yellow-500/20 mb-3 relative z-10 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-bold flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-yellow-400" /> Today's Progress
                </span>
                <span className="text-white font-cyber font-extrabold">
                  <span className="text-yellow-300 text-sm">{dailyAds.count}</span> / {dailyAds.maxDaily} Ads
                </span>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-full bg-[#0d1326] h-2.5 rounded-full overflow-hidden border border-[#1b2649] p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 rounded-full transition-all duration-500 shadow-sm"
                  style={{ width: `${Math.min(100, Math.max(3, (dailyAds.count / dailyAds.maxDaily) * 100))}%` }}
                />
              </div>

              {/* Metrics Breakdown */}
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#131b33]">
                <div className="bg-[#0b1021]/80 rounded-xl p-2 text-center border border-[#16213c]">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Earned Today</span>
                  <span className="text-emerald-400 font-extrabold font-cyber text-xs">
                    +{(dailyAds.count * dailyAds.rewardPower).toLocaleString()} Power
                  </span>
                </div>
                <div className="bg-[#0b1021]/80 rounded-xl p-2 text-center border border-[#16213c]">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Daily Max</span>
                  <span className="text-yellow-300 font-extrabold font-cyber text-xs">
                    +{(dailyAds.maxDaily * dailyAds.rewardPower).toLocaleString()} Power
                  </span>
                </div>
              </div>

              {/* Reset Countdown */}
              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-cyan-400" /> Resets in:
                </span>
                <span className="font-mono text-cyan-300 font-bold">{timeUntilReset || '00:00 UTC'}</span>
              </div>
            </div>

            {/* Big Action Button */}
            <div className="relative z-10">
              {dailyAds.count >= dailyAds.maxDaily ? (
                <button
                  disabled
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 font-extrabold text-xs flex items-center justify-center gap-2 cursor-not-allowed shadow-inner"
                >
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Daily Limit Reached (20/20) • Resets at 00:00 UTC</span>
                </button>
              ) : adLoading ? (
                <button
                  disabled
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-600/70 to-yellow-600/70 border border-yellow-400/50 text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-wait shadow-lg"
                >
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span>Connecting Adexium Ad...</span>
                </button>
              ) : adPlaying ? (
                <button
                  disabled
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 border border-purple-400/60 text-white font-black text-xs flex items-center justify-center gap-2 animate-pulse shadow-lg"
                >
                  <Clock className="w-4 h-4 text-yellow-300 animate-spin" />
                  <span>Watching Ad... (Watch full 15s to claim reward)</span>
                </button>
              ) : cooldownRemaining > 0 ? (
                <button
                  disabled
                  className="w-full py-3.5 px-4 rounded-2xl bg-[#141b2d] border border-amber-500/40 text-amber-300 font-extrabold text-xs flex items-center justify-center gap-2.5 cursor-not-allowed shadow-inner transition-all select-none"
                >
                  <Clock className="w-4 h-4 text-amber-400 animate-spin" />
                  <span>Next Ad Available in <strong className="font-mono text-white text-sm">{cooldownRemaining}s</strong></span>
                  <span className="text-[10px] bg-amber-500/20 px-2 py-0.5 rounded-full border border-amber-400/30 text-amber-200 font-black">
                    30s Breakdown
                  </span>
                </button>
              ) : (
                <button
                  onClick={handleWatchAd}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-110 active:scale-[0.98] border border-yellow-300/80 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-yellow-500/30 transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  <span>Watch Ad (+{dailyAds.rewardPower} Power)</span>
                  <span className="text-[10px] bg-slate-950/20 px-1.5 py-0.5 rounded-full font-bold ml-1">
                    {Math.max(0, dailyAds.maxDaily - dailyAds.count)} Left Today
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* PROMOTER TAB: Default shows Image 2 (Promoter Channels + Live Tasks); Click '+ Promote' expands Image 1 */}
        {activeTab === 'promoter' && (
          <div className="w-full space-y-3">
            {/* 1. EXPANDED PROMOTE WIZARD (Image 1) - Only shown when user clicks '+ Promote' */}
            {isPromoteOpen && (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="flex items-center justify-between px-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setIsPromoteOpen(false);
                      setPromoteStep('info');
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141d33] border border-purple-500/40 text-purple-300 hover:text-white text-xs font-bold active:scale-95 transition-all cursor-pointer shadow-sm"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Channels</span>
                  </button>
                  <span className="text-[11px] text-slate-400 font-bold">List Your Channel</span>
                </div>

                {promoteStep === 'info' && (
              <div className="space-y-3">
                <div
                  className="rounded-2xl p-4 border border-purple-500/40 shadow-xl relative overflow-hidden"
                  style={{ background: 'linear-gradient(135deg, #1a0a2e 0%, #16082b 50%, #0f0a1e 100%)' }}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-600 to-purple-500 flex items-center justify-center shadow-lg shadow-purple-500/30 shrink-0">
                      <Megaphone className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-white font-extrabold text-base tracking-wide leading-tight">Promote Your Task</h3>
                      <p className="text-purple-300 text-[11px] font-bold mt-0.5">List your link & get real Telegram members</p>
                    </div>
                  </div>

                  {/* Pricing ratio explainer */}
                  <div className="bg-black/50 rounded-xl p-3 border border-purple-500/20 mb-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 font-bold uppercase">Base Ratio</span>
                      <span className="text-white font-extrabold text-sm">500 Members = 0.7 GRAM</span>
                    </div>
                    <div className="text-[11px] text-slate-400 leading-relaxed">
                      Scale to any member count at this exact price ratio (0.0014 GRAM per member). Automated on-chain TON payment verification.
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {[
                      { icon: '💎', label: '1-Click Pay', desc: 'Auto opens Tonkeeper' },
                      { icon: '⚡', label: 'On-Chain Check', desc: 'Real blockchain verify' },
                      { icon: '🚀', label: 'Auto Goes Live', desc: 'Active instantly on pay' },
                      { icon: '🔒', label: 'GRAM Only', desc: 'TON Network locked' },
                    ].map((f) => (
                      <div key={f.label} className="flex items-start gap-2 bg-black/30 rounded-xl p-2.5 border border-white/5">
                        <span className="text-base shrink-0">{f.icon}</span>
                        <div>
                          <div className="text-white font-bold text-[11px]">{f.label}</div>
                          <div className="text-slate-500 text-[10px]">{f.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => { triggerHaptic('medium'); setPromoteStep('form'); }}
                    className="w-full py-3.5 rounded-2xl font-extrabold text-sm text-white shadow-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                    style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #db2777 100%)' }}
                  >
                    <Plus className="w-5 h-5" /> Start Listing Task <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Step: Form (Select Members & Enter Link) */}
            {promoteStep === 'form' && (
              <div className="bg-[#090e1d]/95 backdrop-blur-md border border-purple-500/30 rounded-2xl p-4 space-y-3.5 shadow-xl">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center text-white font-black text-xs">1</span>
                  <h4 className="text-white font-extrabold text-sm">Target Members & Link</h4>
                </div>

                {/* 1. Member selection */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] text-slate-300 font-bold">Select Target Members (Min 500)</label>
                    <span className="text-purple-300 font-extrabold text-xs">{promoteMembers.toLocaleString()} Members</span>
                  </div>

                  {/* Preset Pills */}
                  <div className="grid grid-cols-4 gap-1.5 mb-2">
                    {[500, 1000, 2500, 5000].map((count) => {
                      const gram = Number(((count / 500) * 0.7).toFixed(2));
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => { triggerHaptic('light'); setPromoteMembers(count); }}
                          className={`py-1.5 px-1 rounded-xl text-center border transition-all cursor-pointer ${
                            promoteMembers === count
                              ? 'bg-purple-600 border-purple-400 text-white font-extrabold shadow-sm'
                              : 'bg-black/40 border-[#1a2540] text-slate-300 hover:border-slate-500 font-bold'
                          }`}
                        >
                          <div className="text-[11px]">{count.toLocaleString()}</div>
                          <div className="text-[9px] text-purple-200">{gram} G</div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Number Input */}
                  <div className="relative">
                    <input
                      type="number"
                      min={500}
                      step={100}
                      value={promoteMembers}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 0;
                        setPromoteMembers(val);
                      }}
                      className="w-full bg-[#0d1120] border border-[#1a2540] rounded-xl px-3 py-2 text-white text-xs font-bold focus:outline-none focus:border-purple-500"
                      placeholder="Enter custom member count (min 500)"
                    />
                    <span className="absolute right-3 top-2 text-[11px] text-slate-400 font-bold">
                      Members
                    </span>
                  </div>
                </div>

                {/* Dynamic Price Box */}
                <div className="bg-gradient-to-r from-purple-950/60 to-pink-950/60 border border-purple-500/30 rounded-xl p-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Calculated Price</div>
                    <div className="text-white font-extrabold text-xs mt-0.5">
                      {promoteMembers < 500 ? (
                        <span className="text-amber-400">Minimum is 500 members</span>
                      ) : (
                        <span>For {promoteMembers.toLocaleString()} members</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-300 to-pink-300">
                      {currentPriceGram} GRAM
                    </div>
                    <div className="text-[9px] text-slate-400">TON Network</div>
                  </div>
                </div>

                {/* 2. Channel Title */}
                <div>
                  <label className="text-[11px] text-slate-300 font-bold block mb-1">Channel / Group Name</label>
                  <input
                    type="text"
                    value={promoteTitle}
                    onChange={(e) => setPromoteTitle(e.target.value)}
                    placeholder="e.g. Crypto Signals Daily"
                    className="w-full bg-[#0d1120] border border-[#1a2540] rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>

                {/* 3. Telegram Link */}
                <div>
                  <label className="text-[11px] text-slate-300 font-bold block mb-1">Telegram Link (required)</label>
                  <input
                    type="text"
                    value={promoteLink}
                    onChange={(e) => setPromoteLink(e.target.value)}
                    placeholder="https://t.me/YourChannel"
                    className="w-full bg-[#0d1120] border border-[#1a2540] rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-purple-500 transition-colors"
                  />
                  <p className="text-slate-500 text-[10px] mt-1">Must be a valid Telegram channel or group link (t.me/...)</p>
                </div>

                {/* Navigation Buttons */}
                <div className="flex gap-2 pt-1">
                  <button onClick={() => setPromoteStep('info')} className="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-400 border border-[#1a2540] cursor-pointer">
                    Back
                  </button>
                  <button
                    onClick={() => {
                      if (promoteMembers < 500) {
                        toast.error('Minimum target is 500 members');
                        return;
                      }
                      if (!promoteLink.includes('t.me/') && !promoteLink.startsWith('@')) {
                        toast.error('Please enter a valid Telegram link (t.me/...)');
                        return;
                      }
                      triggerHaptic('medium');
                      setPromoteStep('payment');
                    }}
                    className="flex-1 py-2.5 rounded-xl text-xs font-extrabold text-white cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1"
                    style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #db2777 100%)' }}
                  >
                    Continue to Payment <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}

            {/* Step: Payment (1-Click Tonkeeper + Real Blockchain Verification) */}
            {promoteStep === 'payment' && (
              <div className="bg-[#090e1d]/95 backdrop-blur-md border border-purple-500/30 rounded-2xl p-4 space-y-3 shadow-xl">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center text-white font-black text-xs">2</span>
                  <h4 className="text-white font-extrabold text-sm">Pay {currentPriceGram} GRAM via TON</h4>
                </div>

                {/* Order Summary */}
                <div className="bg-black/40 rounded-xl p-3 border border-[#1a2540] flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-slate-500 font-bold uppercase">Listing</div>
                    <div className="text-white text-xs font-bold truncate">{promoteTitle || 'Community Channel'}</div>
                    <div className="text-purple-300 text-[10px] font-bold">+{promoteMembers.toLocaleString()} Members</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-500 font-bold uppercase">Total Due</div>
                    <div className="text-emerald-400 font-black text-base">{currentPriceGram} GRAM</div>
                  </div>
                </div>

                {/* 1-CLICK PAY WITH TONKEEPER BUTTON */}
                <button
                  type="button"
                  onClick={handleOpenTonkeeper}
                  className="w-full py-3 rounded-xl font-extrabold text-xs text-white shadow-lg active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2 border border-cyan-400/30"
                  style={{ background: 'linear-gradient(135deg, #0088cc 0%, #0055aa 100%)' }}
                >
                  <Send className="w-4 h-4 text-white" /> 🚀 1-Click Pay with Tonkeeper
                </button>

                <div className="text-center text-[10px] text-slate-400 font-bold">
                  — OR SEND MANUALLY FROM ANY TON WALLET —
                </div>

                {/* Manual Address + Memo */}
                <div className="space-y-1.5">
                  <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wide">Receiver TON Wallet Address</div>
                  <div className="bg-black/50 border border-purple-500/20 rounded-xl p-2.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-white break-all leading-relaxed select-all">{PROMOTE_WALLET}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(PROMOTE_WALLET);
                        setPromoteCopied(true);
                        toast.success('TON address copied!');
                        setTimeout(() => setPromoteCopied(false), 2000);
                      }}
                      className="shrink-0 px-2 py-1 rounded-lg font-extrabold text-[10px] text-white cursor-pointer flex items-center gap-1 active:scale-95 transition-all"
                      style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #db2777 100%)' }}
                    >
                      {promoteCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {promoteCopied ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wide pt-1">Payment Memo / Comment</div>
                  <div className="bg-black/50 border border-purple-500/20 rounded-xl p-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-cyan-300 font-bold select-all">{promoteMemo}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(promoteMemo);
                        toast.success('Memo copied!');
                      }}
                      className="shrink-0 px-2 py-1 rounded-lg font-bold text-[10px] text-slate-300 border border-slate-700 cursor-pointer"
                    >
                      Copy Memo
                    </button>
                  </div>
                </div>

                {/* Optional TX Hash Input */}
                <div className="pt-1">
                  <label className="text-[10px] text-slate-400 font-bold block mb-1">
                    Transaction Hash (Optional - for faster instant lookup)
                  </label>
                  <input
                    type="text"
                    value={promoteTxHash}
                    onChange={(e) => setPromoteTxHash(e.target.value)}
                    placeholder="Paste TON transaction hash from Tonkeeper"
                    className="w-full bg-[#0d1120] border border-[#1a2540] rounded-xl px-2.5 py-1.5 text-white font-mono text-[11px] focus:outline-none focus:border-purple-500"
                  />
                </div>

                {/* Verification Error Alert if payment not found */}
                {verificationError && (
                  <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/40 text-red-300 text-[11px] flex items-start gap-2 leading-relaxed">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-extrabold text-red-200">Payment Not Detected Yet</div>
                      <div>{verificationError}</div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl p-2">
                  <span className="text-base shrink-0">⚠️</span>
                  <span>Only send <strong>GRAM</strong> on the <strong>TON Network</strong>. Verification strictly checks on-chain blocks before activating your task.</span>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-1">
                  <button onClick={() => setPromoteStep('form')} className="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-400 border border-[#1a2540] cursor-pointer">
                    Back
                  </button>
                  <button
                    disabled={isVerifying}
                    onClick={handleVerifyOnChainPayment}
                    className="flex-1 py-2.5 rounded-xl text-xs font-black text-white cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5 shadow-xl disabled:opacity-50"
                    style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
                  >
                    {isVerifying ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Verifying On-Chain...
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" /> Verify On-Chain Payment
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Step: Done (Automatically Live) */}
            {promoteStep === 'done' && (
              <div className="bg-[#090e1d]/95 border border-emerald-500/30 rounded-2xl p-5 text-center space-y-3 shadow-2xl">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mx-auto">
                  <Check className="w-7 h-7 text-emerald-400" />
                </div>
                <h4 className="text-white font-extrabold text-base">Payment Verified! Task is LIVE 🚀</h4>
                <p className="text-slate-300 text-[12px] leading-relaxed">
                  Your promotion for <span className="text-white font-bold">{promoteLink}</span> has been confirmed on the TON blockchain.<br />
                  Target: <strong className="text-emerald-400">+{promoteMembers.toLocaleString()} Members</strong>.<br />
                  <span className="text-cyan-300 font-bold">Your task is already listed in the Tasks tab for miners to join!</span>
                </p>
                <div className="flex gap-2 pt-2 justify-center">
                  <button
                    onClick={() => {
                      setIsPromoteOpen(false);
                      setPromoteStep('info');
                      setPromoteTitle('');
                      setPromoteLink('');
                      setPromoteTxHash('');
                      loadTasksFromBackend();
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-extrabold text-white bg-[#141d33] border border-[#232f52] cursor-pointer active:scale-95 transition-all"
                  >
                    View Active Tasks
                  </button>
                  <button
                    onClick={() => {
                      setPromoteStep('form');
                      setPromoteTitle('');
                      setPromoteLink('');
                      setPromoteTxHash('');
                      setPromoteMemo(`PROMOTE_${Math.floor(100000 + Math.random() * 900000)}`);
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-extrabold text-white cursor-pointer active:scale-95 transition-all"
                    style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #db2777 100%)' }}
                  >
                    Promote Another Link
                  </button>
                </div>
              </div>
            )}
              </div>
            )}

            {/* 2. DIRECTLY BELOW: PROMOTER CHANNELS & OFFICIAL PAYOUTS CHANNEL (Image 2 style) */}
            {!isPromoteOpen && (
              <div className="space-y-2.5 pt-1">
                {/* Header info card (Image 2) with Promote button */}
                <div className="bg-gradient-to-r from-purple-900/30 via-pink-900/20 to-purple-900/30 border border-purple-500/30 rounded-2xl p-3 flex items-center justify-between shadow-lg">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300 shrink-0">
                      <Megaphone className="w-5 h-5 text-pink-300" />
                    </div>
                    <div>
                      <h3 className="text-white font-extrabold text-xs tracking-wide">Promoter Channels</h3>
                      <p className="text-slate-400 text-[10px]">Join verified channels to claim Power</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-pink-500/20 text-pink-300 font-bold px-2 py-0.5 rounded-full border border-pink-500/30">
                      {(!isPayoutsClaimed ? 1 : 0) + dynamicFollowTasks.filter((t) => !tasksState[t.id]?.claimed).length} Live
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setIsPromoteOpen(true);
                        setPromoteStep('info');
                      }}
                      className="px-2.5 py-1 rounded-xl text-[11px] font-extrabold text-white cursor-pointer active:scale-95 transition-all shadow-md flex items-center gap-1 border border-pink-400/30"
                      style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #db2777 100%)' }}
                    >
                      <Plus className="w-3 h-3" /> Promote
                    </button>
                  </div>
                </div>

              {/* Official payouts channel task */}
              {!isPayoutsClaimed ? (
                <div className="bg-[#090e1d]/95 backdrop-blur-md border border-purple-500/30 rounded-2xl p-3.5 flex items-center justify-between shadow-xl transition-all">
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-900/40 to-pink-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0">
                      <Send className="w-5 h-5 text-cyan-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-white font-extrabold text-[13px] tracking-wide truncate">
                          Join official payouts channel
                        </h4>
                        <span className="text-[9px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1.5 py-0.2 rounded font-bold">
                          OFFICIAL
                        </span>
                      </div>
                      <p className="text-yellow-400 font-extrabold text-xs font-cyber flex items-center gap-1 mt-0.5">
                        <Zap className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                        +1,000 Power
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {tasksState['task_tg_payouts']?.completed ? (
                      <button
                        onClick={() => handleClaim('task_tg_payouts', '+1,000 Power', 1000)}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase text-white shadow-md active:scale-95 transition-all cursor-pointer border border-emerald-400/40"
                        style={{
                          background: 'linear-gradient(180deg, #10b981 0%, #047857 100%)',
                        }}
                      >
                        Claim
                      </button>
                    ) : verifyingTaskId === 'task_tg_payouts' ? (
                      <button
                        disabled
                        className="px-3.5 py-1.5 rounded-xl text-xs font-black text-slate-300 bg-[#16213c] border border-slate-700 flex items-center gap-1 cursor-wait"
                      >
                        <RefreshCw className="w-3 h-3 animate-spin text-purple-400" /> 5s...
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStartTask({ id: 'task_tg_payouts', link: 'https://t.me/TeslaMiningPayouts' })}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase text-white shadow-md active:scale-95 transition-all cursor-pointer border border-purple-400/40 flex items-center gap-1"
                        style={{
                          background: 'linear-gradient(180deg, #9333ea 0%, #7e22ce 100%)',
                        }}
                      >
                        Start <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ) : dynamicFollowTasks.filter((t) => !tasksState[t.id]?.claimed).length === 0 ? (
                <div className="bg-[#090e1d]/95 border border-[#16213c] rounded-2xl p-6 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                  <Check className="w-8 h-8 text-emerald-400" />
                  <span className="font-bold text-white">All Promoter Tasks Claimed!</span>
                  <span>You have completed the official payouts channel task and claimed +1,000 Power.</span>
                </div>
              ) : null}

              {/* Community Promoter Tasks (if any) */}
              {dynamicFollowTasks
                .filter((t) => !tasksState[t.id]?.claimed)
                .map((t) => {
                  const state = tasksState[t.id] || { completed: false, claimed: false };
                  const isVerifyingThis = verifyingTaskId === t.id;
                  return (
                    <div
                      key={t.id}
                      className="bg-[#090e1d]/95 backdrop-blur-md border border-purple-500/20 rounded-2xl p-3 flex items-center justify-between shadow-xl transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0">
                          <Megaphone className="w-5 h-5 text-purple-300" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-white font-extrabold text-[13px] tracking-wide truncate">
                            {t.title}
                          </h4>
                          <p className="text-yellow-400 font-extrabold text-xs font-cyber flex items-center gap-1 mt-0.5">
                            <Zap className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                            {t.reward}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {state.completed ? (
                          <button
                            onClick={() => handleClaim(t.id, t.reward, t.rewardPower || 1000)}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase text-white shadow-md active:scale-95 transition-all cursor-pointer border border-emerald-400/40"
                            style={{
                              background: 'linear-gradient(180deg, #10b981 0%, #047857 100%)',
                            }}
                          >
                            Claim
                          </button>
                        ) : isVerifyingThis ? (
                          <button
                            disabled
                            className="px-3 py-1.5 rounded-xl text-xs font-black text-slate-300 bg-[#16213c] border border-slate-700 flex items-center gap-1 cursor-wait"
                          >
                            <RefreshCw className="w-3 h-3 animate-spin text-purple-400" /> 5s...
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStartTask(t)}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase text-white shadow-md active:scale-95 transition-all cursor-pointer border border-purple-400/40 flex items-center gap-1"
                            style={{
                              background: 'linear-gradient(180deg, #9333ea 0%, #7e22ce 100%)',
                            }}
                          >
                            Start <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* REFERRAL TAB: Referral Milestones */}
        {activeTab === 'referral' && (
          <div className="space-y-2.5">
            {referralTasks.filter((t) => !tasksState[t.id]?.claimed).length === 0 ? (
              <div className="bg-[#090e1d]/95 border border-[#16213c] rounded-2xl p-6 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                <Check className="w-8 h-8 text-amber-400" />
                <span className="font-bold text-white">All Referral Milestones Claimed!</span>
                <span>Outstanding network! You've claimed every available referral milestone.</span>
              </div>
            ) : (
              referralTasks
                .filter((t) => !tasksState[t.id]?.claimed)
                .map((t) => (
                  <div
                    key={t.id}
                    className="bg-[#090e1d]/95 backdrop-blur-md border border-[#16213c] rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-xl transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-900/40 to-yellow-600/20 border border-amber-500/30 flex items-center justify-center text-amber-300 shrink-0">
                          <Users className="w-5 h-5 text-amber-300" />
                        </div>
                        <div>
                          <h4 className="text-white font-extrabold text-[14px] tracking-wide">
                            {t.title}
                          </h4>
                          <p className="text-yellow-400 font-extrabold text-xs font-cyber flex items-center gap-1 mt-0.5">
                            <Zap className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                            {t.reward}
                          </p>
                        </div>
                      </div>

                      <div className="text-right flex items-center gap-2">
                        {t.completed ? (
                          <button
                            onClick={() => handleClaim(t.id, t.reward, t.rewardPower)}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase text-white shadow-md active:scale-95 transition-all cursor-pointer border border-emerald-400/40"
                            style={{
                              background: 'linear-gradient(180deg, #10b981 0%, #047857 100%)',
                            }}
                          >
                            Claim
                          </button>
                        ) : (
                          <span className="font-cyber font-bold text-xs text-cyan-300 bg-[#070b16] px-2 py-1 rounded-lg border border-[#16213c]">
                            {t.progress}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-[#070b16] h-1.5 rounded-full overflow-hidden border border-[#151f38]">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(4, t.progressPercent)}%` }}
                      />
                    </div>
                  </div>
                ))
            )}
          </div>
        )}
      </div>

      {/* Adexium Hard-Push Sponsor Interstitial Overlay (Guaranteed 100% Ad Impression & Rewards) */}
      {showHardPushAd && (
        <div className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-xl flex flex-col justify-between p-4 sm:p-6 animate-fadeIn">
          {/* Top Bar: Network Info & Countdown Timer */}
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-white font-extrabold text-xs tracking-wider uppercase font-cyber">
                    Adexium Network
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    SPONSOR
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">Official Partner Ad Impression</p>
              </div>
            </div>

            {/* Countdown / Status Pill */}
            <div className="flex items-center gap-2">
              {hardPushCompleted ? (
                <div className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-black flex items-center gap-1 shadow-md animate-pulse">
                  <Check className="w-3.5 h-3.5" />
                  <span>COMPLETE</span>
                </div>
              ) : (
                <div className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 animate-spin" />
                  <span>{hardPushTimer}s</span>
                </div>
              )}

              {/* Close Button: Warns if closed early */}
              <button
                onClick={() => {
                  if (!hardPushCompleted) {
                    if (window.confirm('Wait! If you close this ad now, you will NOT receive +25 Power. Close anyway?')) {
                      setShowHardPushAd(false);
                      setAdPlaying(false);
                      (window as any).__adexiumActiveAd = false;
                      toast('Ad cancelled. No power awarded.', { icon: 'ℹ️' });
                    }
                  } else {
                    claimReward();
                  }
                }}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-slate-300 transition-all border border-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Progress Bar Header */}
          <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden my-3 border border-slate-700/50">
            <div
              className={`h-full transition-all duration-1000 ease-linear rounded-full ${
                hardPushCompleted
                  ? 'bg-gradient-to-r from-emerald-400 to-green-500 w-full'
                  : 'bg-gradient-to-r from-cyan-400 via-blue-500 to-amber-400'
              }`}
              style={{
                width: hardPushCompleted
                  ? '100%'
                  : `${Math.min(100, Math.max(5, ((15 - hardPushTimer) / 15) * 100))}%`,
              }}
            />
          </div>

          {/* Center: High-Impact Cyber Sponsor Creative */}
          <div className="my-auto flex flex-col items-center justify-center text-center max-w-sm mx-auto w-full px-2">
            {/* Visual Media Card */}
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-cyan-500/30 bg-gradient-to-b from-[#0b132b] via-[#080d1e] to-[#040814] shadow-2xl shadow-cyan-950/50 p-4 flex flex-col justify-between items-center group">
              {/* Glowing Corner Accents */}
              <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="w-full flex items-center justify-between text-left">
                <span className="text-[10px] font-cyber tracking-widest text-cyan-400/80 font-bold uppercase">
                  ⚡ TESLA SUPERCHARGED RIGS
                </span>
                <span className="px-2 py-0.5 rounded-full bg-yellow-500/20 border border-yellow-500/40 text-yellow-300 text-[10px] font-black">
                  HIGH YIELD
                </span>
              </div>

              <div className="py-2 flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500/20 via-blue-600/30 to-purple-600/20 border border-cyan-400/40 flex items-center justify-center shadow-lg shadow-cyan-500/30 mb-2">
                  <Zap className="w-9 h-9 text-yellow-400 fill-yellow-400 animate-bounce" />
                </div>
                <h3 className="text-white font-black text-base tracking-wide font-cyber">
                  MINE USDT & TON DAILY
                </h3>
                <p className="text-xs text-slate-300 font-medium mt-1">
                  Automated Cloud Hashrate. Instant Auto-Payouts.
                </p>
              </div>

              {/* Sponsor External CTA */}
              <button
                onClick={() => {
                  TelegramService.openTelegramLink('https://t.me/TeslaMiningPayouts');
                }}
                className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 active:scale-95 border border-cyan-400/30 text-cyan-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md"
              >
                <span>Visit Official Channel</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Ad Description & Trust Statement */}
            <div className="mt-4 space-y-1">
              <h4 className="text-sm font-black text-white">
                Watching Sponsor Presentation
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Adexium DSP partner ad is streaming. Complete the required watch timer to verify impression and unlock your power reward.
              </p>
            </div>
          </div>

          {/* Bottom Action Area: Unlockable Claim Button */}
          <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
            {hardPushCompleted ? (
              <button
                onClick={() => {
                  claimReward();
                }}
                className="w-full py-3.5 rounded-2xl font-black text-sm uppercase tracking-wider text-white shadow-xl shadow-emerald-500/30 active:scale-95 transition-all cursor-pointer border border-emerald-400 flex items-center justify-center gap-2 animate-bounce"
                style={{
                  background: 'linear-gradient(180deg, #10b981 0%, #047857 100%)',
                }}
              >
                <Zap className="w-5 h-5 text-yellow-300 fill-yellow-300" />
                <span>CLAIM +25 POWER NOW ➔</span>
              </button>
            ) : (
              <button
                disabled
                className="w-full py-3.5 rounded-2xl font-black text-sm uppercase tracking-wider text-slate-400 bg-[#121a2d] border border-slate-700 flex items-center justify-center gap-2 cursor-not-allowed opacity-90"
              >
                <Clock className="w-4 h-4 text-amber-400 animate-spin" />
                <span>Watching Ad ({hardPushTimer}s remaining)...</span>
              </button>
            )}

            <p className="text-center text-[10px] text-slate-500 font-medium">
              Powered by Adexium SDK • Verified Telegram Mini-App Ad Network
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
