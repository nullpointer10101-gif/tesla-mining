import React, { useState, useEffect } from 'react';
import { Send, Users, Check, Zap, ArrowRight, Megaphone, Tv, Play, Clock, Award, RefreshCw, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic } from '../utils/telegram';
import { TelegramService, getActiveTelegramId } from '../services/telegram';
import { playFeedback } from '../services/sound';
import { api } from '../services/api';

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
  rewardPower: number;
  icon: string;
  link: string;
  isCommunity?: boolean;
}

export const TasksPage: React.FC<TasksPageProps> = ({
  onSuccess,
}) => {
  const { t: tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<'referral' | 'promoter' | 'ads'>('referral');
  const [verifyingTaskId, setVerifyingTaskId] = useState<string | null>(null);

  // Daily Ads state (120 ads / day per user, +500 Power reward each)
  const [dailyAds, setDailyAds] = useState<{
    count: number;
    maxDaily: number;
    remaining: number;
    rewardPower: number;
  }>({
    count: 0,
    maxDaily: 120,
    remaining: 120,
    rewardPower: 500,
  });
  const [adLoading, setAdLoading] = useState(false);
  const [adPlaying, setAdPlaying] = useState(false);
  const [timeUntilReset, setTimeUntilReset] = useState<string>('');

  // Dynamic tasks loaded from backend
  const [dynamicTasks, setDynamicTasks] = useState<any[]>([]);
  const [realReferralCount, setRealReferralCount] = useState<number>(0);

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
          maxDaily: user.dailyAds.maxDaily || 120,
          remaining: typeof user.dailyAds.remaining === 'number' ? user.dailyAds.remaining : Math.max(0, 120 - (user.dailyAds.count || 0)),
          rewardPower: user.dailyAds.rewardPower || 500,
        });
      }
    }).catch(() => {});
  }, []);

  // Listed Promoter Tasks directly shown in Promoter Tab
  const defaultPromoterTasks: FollowTaskItem[] = [
    {
      id: 'task_promoter_alpha',
      title: 'Join Tesla Alpha Miners Community',
      reward: '+2,500 Power',
      rewardPower: 2500,
      icon: 'telegram',
      link: 'https://t.me/TeslaMiningPayouts',
      isCommunity: true,
    },
    {
      id: 'task_promoter_crypto_vip',
      title: 'Join TON Crypto Signals VIP',
      reward: '+2,000 Power',
      rewardPower: 2000,
      icon: 'telegram',
      link: 'https://t.me/TeslaMiningPayouts',
      isCommunity: true,
    },
    {
      id: 'task_promoter_gem_hunters',
      title: 'Join Web3 Gem Hunters Network',
      reward: '+1,500 Power',
      rewardPower: 1500,
      icon: 'telegram',
      link: 'https://t.me/TeslaMiningPayouts',
      isCommunity: true,
    },
    {
      id: 'task_promoter_airdrops',
      title: 'Join Daily Telegram Airdrop Hub',
      reward: '+1,500 Power',
      rewardPower: 1500,
      icon: 'telegram',
      link: 'https://t.me/TeslaMiningPayouts',
      isCommunity: true,
    },
  ];

  const dynamicPromoterTasks: FollowTaskItem[] = dynamicTasks
    .filter(
      (dt) =>
        (dt.category === 'community' || dt.category === 'promoter' || dt.category === 'follow') &&
        dt.id !== 'task_tg_payouts' &&
        dt.id !== 'task_follow_x' &&
        dt.icon !== 'x' &&
        !String(dt.title).toLowerCase().includes('twitter') &&
        !defaultPromoterTasks.some((pt) => pt.id === dt.id || (dt.link && pt.link === dt.link))
    )
    .map((dt) => ({
      id: String(dt.id),
      title: String(dt.title || 'Promoted Community Channel'),
      reward: dt.rewardPower ? `+${dt.rewardPower.toLocaleString()} Power` : '+2,000 Power',
      rewardPower: dt.rewardPower || 2000,
      icon: dt.icon || 'telegram',
      link: dt.link || 'https://t.me/TeslaMiningPayouts',
      isCommunity: true,
    }));

  const allPromoterTasks: FollowTaskItem[] = [...defaultPromoterTasks, ...dynamicPromoterTasks];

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

  // Watch Daily Ad & Claim +500 Power with Strict Adexium Validation (120 Ads Daily)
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
              maxDaily: res.maxDaily || 120,
              remaining: res.remaining,
              rewardPower: res.rewardPower || 500,
            });
            toast.success(`🎉 +${res.rewardPower || 500} Power claimed! (${res.count}/120 today)`, {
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

  const handleTabSwitch = (tab: 'referral' | 'promoter' | 'ads') => {
    playFeedback('tab');
    setActiveTab(tab);
  };

  return (
    <div className="w-full max-w-sm mx-auto px-1 py-1 flex flex-col items-center select-none">
      {/* 1. Header Title */}
      <h1 className="text-xl font-extrabold text-white text-center mb-3 tracking-wide drop-shadow-sm font-sans">
        {tr.tasksTitle || 'Tasks & Bounties'}
      </h1>

      {/* 2. 3-Part Subtabs Switcher: Referral, Promoter, Watch Ads */}
      <div className="w-full max-w-sm flex items-center bg-[#090e1c]/90 p-1.5 rounded-2xl border border-[#16213c] mb-3.5 shadow-inner gap-1">
        <button
          onClick={() => handleTabSwitch('referral')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
            activeTab === 'referral'
              ? 'bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20 border border-cyan-400/40'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Referral</span>
        </button>
        <button
          onClick={() => handleTabSwitch('promoter')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
            activeTab === 'promoter'
              ? 'bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 text-white shadow-lg shadow-pink-500/20 border border-pink-400/40'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Megaphone className="w-4 h-4" />
          <span>Promoter</span>
        </button>
        <button
          onClick={() => handleTabSwitch('ads')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
            activeTab === 'ads'
              ? 'bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 text-slate-950 shadow-lg shadow-yellow-500/20 border border-yellow-300/80 font-black'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Tv className="w-4 h-4" />
          <span>Watch Ads</span>
        </button>
      </div>

      {/* 3. Task List Card Container */}
      <div className="w-full max-w-sm space-y-2.5">
        {/* REFERRAL TAB: Official Channel + Referral Milestones */}
        {activeTab === 'referral' && (
          <div className="space-y-2.5">
            {/* Official Channel Bonus Task (Only shown if not claimed) */}
            {!isPayoutsClaimed && (
              <div className="bg-[#090e1d]/95 backdrop-blur-md border border-cyan-500/30 rounded-2xl p-3.5 flex items-center justify-between shadow-xl transition-all">
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0088cc]/30 to-[#0088cc]/10 border border-[#0088cc]/40 text-[#0088cc] flex items-center justify-center shrink-0">
                    <Send className="w-5 h-5 text-cyan-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="text-white font-extrabold text-[13px] tracking-wide truncate">
                        Join official payouts channel
                      </h4>
                      <span className="text-[9px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-1.5 py-0.2 rounded font-bold">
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
                      <RefreshCw className="w-3 h-3 animate-spin text-cyan-400" /> 5s...
                    </button>
                  ) : (
                    <button
                      onClick={() => handleStartTask({ id: 'task_tg_payouts', link: 'https://t.me/TeslaMiningPayouts' })}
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
            )}

            {/* Referral Milestones List */}
            {referralTasks.filter((t) => !tasksState[t.id]?.claimed).length === 0 && isPayoutsClaimed ? (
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

        {/* PROMOTER TAB: Listed Promoter Tasks directly */}
        {activeTab === 'promoter' && (
          <div className="space-y-2.5">
            {/* Header info card */}
            <div className="bg-gradient-to-r from-purple-900/30 via-pink-900/20 to-purple-900/30 border border-purple-500/30 rounded-2xl p-3 flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300 shrink-0">
                  <Megaphone className="w-5 h-5 text-pink-300" />
                </div>
                <div>
                  <h3 className="text-white font-extrabold text-xs tracking-wide">Promoter Channels</h3>
                  <p className="text-slate-400 text-[10px]">Join listed sponsor channels to claim Power</p>
                </div>
              </div>
              <span className="text-[10px] bg-pink-500/20 text-pink-300 font-bold px-2 py-0.5 rounded-full border border-pink-500/30">
                {allPromoterTasks.filter((t) => !tasksState[t.id]?.claimed).length} Live
              </span>
            </div>

            {allPromoterTasks.filter((t) => !tasksState[t.id]?.claimed).length === 0 ? (
              <div className="bg-[#090e1d]/95 border border-[#16213c] rounded-2xl p-6 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                <Check className="w-8 h-8 text-purple-400" />
                <span className="font-bold text-white">All Promoter Tasks Claimed!</span>
                <span>You've completed every available promoter task. New channels added regularly!</span>
              </div>
            ) : (
              allPromoterTasks
                .filter((t) => !tasksState[t.id]?.claimed)
                .map((t) => {
                  const state = tasksState[t.id] || { completed: false, claimed: false };
                  const isVerifyingThis = verifyingTaskId === t.id;
                  return (
                    <div
                      key={t.id}
                      className="bg-[#090e1d]/95 backdrop-blur-md border border-[#16213c] hover:border-purple-500/40 rounded-2xl p-3.5 flex items-center justify-between shadow-xl transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-900/40 to-pink-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0">
                          <Send className="w-5 h-5 text-purple-300" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="text-white font-extrabold text-[13px] tracking-wide truncate">
                              {t.title}
                            </h4>
                            <span className="text-[9px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1.5 py-0.2 rounded font-bold">
                              PROMOTER
                            </span>
                          </div>
                          <p className="text-yellow-400 font-extrabold text-xs font-cyber flex items-center gap-1 mt-0.5">
                            <Zap className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                            {t.reward}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {state.completed ? (
                          <button
                            onClick={() => handleClaim(t.id, t.reward, t.rewardPower || 2000)}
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
                            className="px-3.5 py-1.5 rounded-xl text-xs font-black text-slate-300 bg-[#16213c] border border-slate-700 flex items-center gap-1 cursor-wait"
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
                })
            )}
          </div>
        )}

        {/* WATCH ADS TAB: Dedicated Ad Station */}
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
                      120 / Day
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
                  style={{ width: `${Math.min(100, Math.max(2, (dailyAds.count / dailyAds.maxDaily) * 100))}%` }}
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
                  <span>Daily Limit Reached (120/120) • Resets at 00:00 UTC</span>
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
        )}
      </div>
    </div>
  );
};
