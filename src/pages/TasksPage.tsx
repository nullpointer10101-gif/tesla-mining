import React, { useState, useEffect } from 'react';
import { Cpu, Send, Users, Check, Zap, ArrowRight, Megaphone, Copy, ExternalLink, Plus, Sparkles, AlertTriangle, RefreshCw, Tv, Play, ShieldCheck, Clock, Award } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic } from '../utils/telegram';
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

interface FollowTaskItem {
  id: string;
  title: string;
  reward: string;
  icon: string;
  link: string;
  isCommunity?: boolean;
}

export const TasksPage: React.FC<TasksPageProps> = ({
  totalDepositedUsd = 0,
  totalReinvestedUsd = 0,
  onOpenDeposit,
  onSuccess,
}) => {
  const { t: tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<'ads' | 'referral' | 'follow' | 'other' | 'promote'>('ads');

  // Daily Ads state (20 ads / day per user, +250 Power reward each)
  const [dailyAds, setDailyAds] = useState<{
    count: number;
    maxDaily: number;
    remaining: number;
    rewardPower: number;
  }>({
    count: 0,
    maxDaily: 20,
    remaining: 20,
    rewardPower: 250,
  });
  const [adLoading, setAdLoading] = useState(false);
  const [adPlaying, setAdPlaying] = useState(false);
  const [timeUntilReset, setTimeUntilReset] = useState<string>('');

  // Promote flow state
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

  useEffect(() => {
    loadTasksFromBackend();
    api.getReferrals().then((data) => {
      if (data && typeof data.totalReferrals === 'number') {
        setRealReferralCount(data.totalReferrals);
      }
    }).catch(() => {});

    api.getUser().then((user) => {
      if (user?.claimedTasks && Array.isArray(user.claimedTasks)) {
        setTasksState((prev) => {
          const updated = { ...prev };
          user.claimedTasks.forEach((tid: string) => {
            updated[tid] = { completed: true, claimed: true };
          });
          if (typeof window !== 'undefined') {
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
          rewardPower: user.dailyAds.rewardPower || 250,
        });
      }
    }).catch(() => {});
  }, []);

  const [tasksState, setTasksState] = useState<{ [key: string]: { completed: boolean; claimed: boolean } }>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('tesla_tasks_state');
        if (saved) return JSON.parse(saved);
      } catch (e) {}
    }
    return {
      task_tg_payouts: { completed: false, claimed: false },
    };
  });

  const actualDeposit = Math.max(0, totalDepositedUsd);
  const actualReinvest = Math.max(0, totalReinvestedUsd);

  const defaultOtherTasks = [
    {
      id: 'task_topup_5',
      title: 'Top Up Balance: $5',
      reward: '+10,000 Power',
      rewardPower: 10000,
      completed: actualDeposit >= 5,
      progress: `${Math.min(5, actualDeposit).toFixed(2)} / $5.00`,
      progressPercent: Math.min(100, Math.floor((actualDeposit / 5) * 100)),
      action: onOpenDeposit,
    },
    {
      id: 'task_reinvest_5',
      title: 'Reinvest: $5',
      reward: '+10,000 Power',
      rewardPower: 10000,
      completed: actualReinvest >= 5,
      progress: `${Math.min(5, actualReinvest).toFixed(2)} / $5.00`,
      progressPercent: Math.min(100, Math.floor((actualReinvest / 5) * 100)),
      action: onOpenDeposit,
    },
  ];

  // ONLY official payouts channel in Follow tab (Balanced: +1,000 Power)
  const defaultFollowTasks: FollowTaskItem[] = [
    {
      id: 'task_tg_payouts',
      title: 'Join official payouts channel',
      reward: '+1,000 Power',
      icon: 'telegram',
      link: 'https://t.me/TeslaMiningPayouts',
      isCommunity: false,
    },
  ];

  // Balanced Sustainable referral milestone tiers up to 300 members:
  // 1 ref -> +150 Power
  // 3 ref -> +500 Power
  // 10 ref -> +1,500 Power
  // 25 ref -> +4,000 Power
  // 50 ref -> +8,500 Power
  // 100 ref -> +18,000 Power
  // 200 ref -> +38,000 Power
  // 300 ref -> +60,000 Power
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

  // Merge dynamic backend tasks into follow tasks (Exclude any X/Twitter tasks)
  const dynamicFollowTasks: FollowTaskItem[] = dynamicTasks
    .filter(
      (dt) =>
        (dt.category === 'follow' || dt.category === 'community' || dt.category === 'social') &&
        dt.id !== 'task_follow_x' &&
        dt.icon !== 'x' &&
        !String(dt.title).toLowerCase().includes('twitter') &&
        !String(dt.title).toLowerCase().includes('follow on x') &&
        !defaultFollowTasks.some((ft) => ft.id === dt.id || (dt.link && ft.link === dt.link))
    )
    .map((dt) => ({
      id: String(dt.id),
      title: String(dt.title || 'Community Channel'),
      reward: dt.rewardPower ? `+${dt.rewardPower.toLocaleString()} Power` : '+5,000 Power',
      icon: dt.icon || 'telegram',
      link: dt.link || '',
      isCommunity: Boolean(dt.category === 'community' || dt.priceGram),
    }));

  const allFollowTasks: FollowTaskItem[] = [...defaultFollowTasks, ...dynamicFollowTasks];

  const handleStartTask = (task: any) => {
    triggerHaptic('medium');
    if (task.link) {
      window.open(task.link, '_blank');
      toast.success('Task verification started! Return to claim in 5s.', { icon: '⏳' });
      setTimeout(() => {
        setTasksState((prev) => ({
          ...prev,
          [task.id]: { completed: true, claimed: false },
        }));
      }, 5000);
    } else {
      toast('Complete this goal in the app to unlock your reward!', { icon: '⚡' });
    }
  };

  const handleClaim = (taskId: string, reward: string, rewardPower: number = 0) => {
    playFeedback('coin');
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    toast.success(`Claimed ${reward}!`, { icon: '🎉' });
    setTasksState((prev) => {
      const updated = {
        ...prev,
        [taskId]: { completed: true, claimed: true },
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem('tesla_tasks_state', JSON.stringify(updated));
      }
      return updated;
    });
    api.claimTask(taskId, rewardPower).catch(() => {});
  };

  // Watch Daily Ad & Claim +250 Power with Strict Adexium Validation
  const handleWatchAd = async () => {
    if (dailyAds.count >= dailyAds.maxDaily || dailyAds.remaining <= 0) {
      toast.error(`Daily limit reached! You have completed all ${dailyAds.maxDaily} ads today. Resets at 00:00 UTC.`, { icon: '🛑' });
      return;
    }
    if (adLoading || adPlaying) return;

    triggerHaptic('medium');
    setAdLoading(true);

    try {
      // 1. Check or initialize Adexium Widget instance
      let widget = (window as any).adexiumWidget;
      if (!widget && typeof (window as any).AdexiumWidget !== 'undefined') {
        const isTg = !!((window as any).Telegram?.WebApp?.initDataUnsafe?.user?.id);
        widget = new (window as any).AdexiumWidget({
          wid: '4c49bf4b-afe1-4218-9981-fe9c73ecdc68',
          adFormat: 'interstitial',
          debug: !isTg,
        });
        widget.autoMode();
        (window as any).adexiumWidget = widget;
      }

      if (!widget) {
        setAdLoading(false);
        toast.error('Adexium SDK is not ready yet. Please check your internet or adblocker.');
        return;
      }

      // 2. Request interstitial ad from Adexium (12s timeout safety)
      const adPromise = widget.requestAd('interstitial', true);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('TIMEOUT')), 12000)
      );

      const ads: any = await Promise.race([adPromise, timeoutPromise]);

      if (!ads || !Array.isArray(ads) || ads.length === 0) {
        setAdLoading(false);
        toast.error('No ads available right now. Please try again in a few moments.', { icon: '📺' });
        return;
      }

      // 3. Ad found! Set active watching state
      setAdLoading(false);
      setAdPlaying(true);
      toast('Ad loaded! Please watch the full 15 seconds to claim Power.', { icon: '⏳', duration: 4000 });

      let completedSuccessfully = false;
      let alreadyClaimed = false;

      const claimReward = async () => {
        if (alreadyClaimed) return;
        alreadyClaimed = true;
        setAdPlaying(false);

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
              rewardPower: res.rewardPower || 250,
            });
            toast.success(`🎉 +${res.rewardPower || 250} Power claimed! (${res.count}/20 today)`, {
              duration: 4500,
              icon: '⚡',
            });
            onSuccess?.();
          } else {
            toast.error(res?.error || 'Failed to claim ad reward. Please try again.');
          }
        } catch (err: any) {
          const errMsg = err.response?.data?.error || 'Ad verification error. Please try again.';
          toast.error(errMsg);
        }
      };

      // Listen for Adexium 15-second playback completion
      const unsubCompleted = widget.on('adPlaybackCompleted', () => {
        completedSuccessfully = true;
        claimReward();
      });

      // Listen for ad container close
      const unsubClosed = widget.on('adClosed', () => {
        setAdPlaying(false);
        if (!completedSuccessfully && !alreadyClaimed) {
          toast.error('⚠️ Ad was closed before completing. Watch full 15s to earn power.', { icon: '⚠️' });
        }
        if (typeof unsubCompleted === 'function') unsubCompleted();
        if (typeof unsubClosed === 'function') unsubClosed();
      });

      // 4. Display ad to user
      widget.displayAd(ads, 'interstitial');
    } catch (err: any) {
      setAdLoading(false);
      setAdPlaying(false);
      if (err?.message === 'TIMEOUT') {
        toast.error('Ad request timed out. Please check your internet connection.');
      } else {
        toast.error('Ad service temporary error. Please try again in a few moments.');
      }
    }
  };

  const handleTabSwitch = (tab: 'ads' | 'referral' | 'follow' | 'other' | 'promote') => {
    playFeedback('tab');
    setActiveTab(tab);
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

  return (
    <div className="w-full max-w-sm mx-auto px-1 py-1 flex flex-col items-center select-none">
      {/* 1. Header Title */}
      <h1 className="text-xl font-extrabold text-white text-center mb-3 tracking-wide drop-shadow-sm font-sans">
        {tr.tasksTitle || 'Tasks & Bounties'}
      </h1>

      {/* 2. Top Hero Banner: PROMINENT ADD TASK / PROMOTE LINK BANNER */}
      <div
        onClick={() => {
          handleTabSwitch('promote');
          if (promoteStep === 'done') setPromoteStep('form');
        }}
        className="w-full bg-gradient-to-r from-purple-950/80 via-[#180e2d] to-pink-950/80 border border-purple-500/40 hover:border-purple-400 rounded-2xl p-3 mb-3 shadow-xl cursor-pointer transition-all flex items-center justify-between group active:scale-[0.98]"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center text-white shadow-md shrink-0 group-hover:scale-105 transition-transform">
            <Megaphone className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-white font-black text-xs tracking-wide">Promote Your Link / Task</span>
              <span className="bg-gradient-to-r from-pink-500/30 to-purple-500/30 text-pink-300 text-[9px] font-black px-1.5 py-0.5 rounded-full border border-pink-500/40">
                Min 500 • From 0.7 GRAM
              </span>
            </div>
            <p className="text-slate-400 text-[10px] mt-0.5">
              1-Click Tonkeeper • Auto On-Chain Verification
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-black text-[11px] px-2.5 py-1.5 rounded-xl shadow shrink-0 whitespace-nowrap group-hover:brightness-110">
          <Plus className="w-3.5 h-3.5" /> Add Task
        </div>
      </div>

      {/* 3. Subtabs Switcher (Watch Ads, Referral, Follow, Other) */}
      <div className="w-full max-w-sm flex items-center bg-[#090e1c]/90 p-1 rounded-2xl border border-[#16213c] mb-3.5 shadow-inner gap-0.5">
        <button
          onClick={() => handleTabSwitch('ads')}
          className={`flex-1 py-2 rounded-xl text-[11px] font-black tracking-wide transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
            activeTab === 'ads'
              ? 'bg-gradient-to-r from-amber-600/30 via-yellow-500/20 to-amber-600/30 text-yellow-300 shadow-sm border border-yellow-500/50'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Tv className="w-3 h-3 text-yellow-400" />
          <span>{(tr as any).tabDailyAds || 'Ads'}</span>
          <span className="text-[9px] px-1 rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 font-bold">
            {Math.max(0, dailyAds.maxDaily - dailyAds.count)}
          </span>
        </button>
        <button
          onClick={() => handleTabSwitch('referral')}
          className={`flex-1 py-2 rounded-xl text-[11px] font-black tracking-wide transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'referral'
              ? 'bg-[#141d33] text-white shadow-sm border border-[#232f52]'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {tr.tabReferral || 'Referral'}
        </button>
        <button
          onClick={() => handleTabSwitch('follow')}
          className={`flex-1 py-2 rounded-xl text-[11px] font-black tracking-wide transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'follow'
              ? 'bg-[#141d33] text-white shadow-sm border border-[#232f52]'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {tr.tabFollow || 'Follow'}
        </button>
        <button
          onClick={() => handleTabSwitch('other')}
          className={`flex-1 py-2 rounded-xl text-[11px] font-black tracking-wide transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'other'
              ? 'bg-[#141d33] text-white shadow-sm border border-[#232f52]'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {tr.tabOther || 'Other'}
        </button>
      </div>

      {/* 4. Task List Card Container */}
      <div className="w-full max-w-sm space-y-2.5">
        {/* DAILY ADS TASK */}
        {activeTab === 'ads' && (
          <div className="space-y-3">
            {/* 1. Main Daily Ad Interactive Station */}
            <div className="relative overflow-hidden bg-gradient-to-b from-[#10172e] via-[#0b1021] to-[#060a17] border border-yellow-500/40 rounded-3xl p-4 shadow-2xl">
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
                      <span className="text-yellow-400 font-extrabold font-cyber">+{dailyAds.rewardPower} Power</span> per ad watched
                    </p>
                  </div>
                </div>
              </div>

              {/* Stats & Progress Box */}
              <div className="bg-[#050813]/80 rounded-2xl p-3 border border-yellow-500/20 mb-3.5 relative z-10 space-y-2.5">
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

            {/* 2. Verification & Anti-Abuse Explainer Card */}
            <div className="bg-[#090e1d]/90 border border-[#16213c] rounded-2xl p-3.5 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-yellow-300 font-extrabold">
                <ShieldCheck className="w-4 h-4 text-yellow-400 shrink-0" />
                <span>Strict Ad Validation & Anti-Bot Active</span>
              </div>
              <ul className="text-slate-400 space-y-1.5 text-[11px] leading-relaxed list-disc list-inside">
                <li>
                  Watch the full <strong className="text-white">15-second interstitial ad</strong> until the countdown finishes.
                </li>
                <li>
                  Early closing or skipping will <strong className="text-rose-400">not credit Power</strong>.
                </li>
                <li>
                  Daily limit of <strong className="text-white">20 ads per user</strong> refreshes automatically every midnight (00:00 UTC).
                </li>
                <li>
                  Claimed Power permanently boosts your mining speed and live USD token yield!
                </li>
              </ul>
            </div>
          </div>
        )}
        {/* OTHER TASKS */}
        {activeTab === 'other' &&
          (defaultOtherTasks.filter((t) => !tasksState[t.id]?.claimed).length === 0 ? (
            <div className="bg-[#090e1d]/95 border border-[#16213c] rounded-2xl p-6 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
              <Check className="w-8 h-8 text-emerald-400" />
              <span className="font-bold text-white">All Goals Claimed!</span>
              <span>You've completed and claimed all top up and reinvest rewards.</span>
            </div>
          ) : (
            defaultOtherTasks
              .filter((t) => !tasksState[t.id]?.claimed)
              .map((t) => (
                <div
                  key={t.id}
                  className="bg-[#090e1d]/95 backdrop-blur-md border border-[#16213c] rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-xl transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-900/60 to-purple-600/30 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0 shadow-sm">
                        <Cpu className="w-5 h-5 text-purple-300" />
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
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(4, t.progressPercent)}%` }}
                    />
                  </div>
                </div>
              ))
          ))}

        {/* FOLLOW TASKS */}
        {activeTab === 'follow' &&
          (allFollowTasks.filter((t) => !tasksState[t.id]?.claimed).length === 0 ? (
            <div className="bg-[#090e1d]/95 border border-[#16213c] rounded-2xl p-6 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
              <Check className="w-8 h-8 text-emerald-400" />
              <span className="font-bold text-white">All Follow Tasks Completed!</span>
              <span>You've claimed all available channel rewards. Check back later for new partner channels.</span>
            </div>
          ) : (
            allFollowTasks
              .filter((t) => !tasksState[t.id]?.claimed)
              .map((t) => {
                const state = tasksState[t.id] || { completed: false, claimed: false };
                return (
                  <div
                    key={t.id}
                    className="bg-[#090e1d]/95 backdrop-blur-md border border-[#16213c] rounded-2xl p-3.5 flex items-center justify-between shadow-xl transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                          t.icon === 'telegram'
                            ? 'bg-gradient-to-tr from-[#0088cc]/30 to-[#0088cc]/10 border-[#0088cc]/40 text-[#0088cc]'
                            : 'bg-gradient-to-tr from-gray-800 to-gray-900 border-gray-700 text-white'
                        }`}
                      >
                        {t.icon === 'telegram' ? (
                          <Send className="w-5 h-5 text-cyan-300" />
                        ) : (
                          <span className="font-black text-sm text-white">𝕏</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-white font-extrabold text-[13px] tracking-wide truncate">
                            {t.title}
                          </h4>
                          {t.isCommunity && (
                            <span className="text-[9px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1 rounded font-bold">
                              COMMUNITY
                            </span>
                          )}
                        </div>
                        <p className="text-yellow-400 font-extrabold text-xs font-cyber flex items-center gap-1 mt-0.5">
                          <Zap className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                          {t.reward}
                        </p>
                      </div>
                    </div>

                    {/* Action Button: Start or Claim */}
                    <div className="shrink-0">
                      {state.completed ? (
                        <button
                          onClick={() => handleClaim(t.id, t.reward, 1000)}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase text-white shadow-md active:scale-95 transition-all cursor-pointer border border-emerald-400/40"
                          style={{
                            background: 'linear-gradient(180deg, #10b981 0%, #047857 100%)',
                          }}
                        >
                          Claim
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStartTask(t)}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase text-white shadow-md active:scale-95 transition-all cursor-pointer border border-cyan-400/40 flex items-center gap-1"
                          style={{
                            background: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)',
                          }}
                        >
                          Start <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
          ))}

        {/* REFERRAL TASKS */}
        {activeTab === 'referral' &&
          (referralTasks.filter((t) => !tasksState[t.id]?.claimed).length === 0 ? (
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
          ))}

        {/* PROMOTE TAB / ADD TASK VIEW */}
        {activeTab === 'promote' && (
          <div className="w-full space-y-3">
            {/* Step: Info & Pricing Card */}
            {promoteStep === 'info' && (
              <div className="space-y-3">
                <div
                  className="rounded-2xl p-4 border border-purple-500/30 shadow-xl"
                  style={{ background: 'linear-gradient(135deg, #1a0a2e 0%, #16082b 50%, #0f0a1e 100%)' }}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center shadow-lg shrink-0">
                      <Megaphone className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-white font-extrabold text-base tracking-wide leading-tight">Promote Your Task</h3>
                      <p className="text-purple-300 text-[11px] font-bold mt-0.5">List your link & get real Telegram members</p>
                    </div>
                  </div>

                  {/* Pricing ratio explainer */}
                  <div className="bg-black/40 rounded-xl p-3 border border-purple-500/20 mb-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 font-bold uppercase">Base Ratio</span>
                      <span className="text-white font-extrabold text-sm">500 Members = 0.7 GRAM</span>
                    </div>
                    <div className="text-[11px] text-slate-400 leading-relaxed">
                      Scale to any member count at this exact price ratio (0.0014 GRAM per member). Automated on-chain TON payment verification.
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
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
                </div>

                <button
                  onClick={() => { triggerHaptic('medium'); setPromoteStep('form'); }}
                  className="w-full py-3.5 rounded-2xl font-extrabold text-sm text-white shadow-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #db2777 100%)' }}
                >
                  <Plus className="w-5 h-5" /> Start Listing Task <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Step: Form (Select Members & Enter Link) */}
            {promoteStep === 'form' && (
              <div className="bg-[#090e1d]/95 backdrop-blur-md border border-[#16213c] rounded-2xl p-4 space-y-3.5">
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
              <div className="bg-[#090e1d]/95 backdrop-blur-md border border-purple-500/30 rounded-2xl p-4 space-y-3">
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
                      setPromoteStep('info');
                      setPromoteTitle('');
                      setPromoteLink('');
                      setPromoteTxHash('');
                      setActiveTab('follow');
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-extrabold text-white bg-[#141d33] border border-[#232f52] cursor-pointer active:scale-95 transition-all"
                  >
                    View in Tasks List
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
      </div>
    </div>
  );
};
