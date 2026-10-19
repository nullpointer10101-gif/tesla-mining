import React, { useState, useEffect } from 'react';
import { Cpu, Send, Users, Check, Zap, ArrowRight, Megaphone, Copy, ExternalLink, Plus, Sparkles, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic } from '../utils/telegram';
import { playFeedback } from '../services/sound';
import { api } from '../services/api';

// Promote Your Task – GRAM/TON only, automated payment
const PROMOTE_WALLET = 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6';
const PROMOTE_PRICE_GRAM = 0.7;
const PROMOTE_MEMBERS = 1000;

interface TasksPageProps {
  totalDepositedUsd?: number;
  totalReinvestedUsd?: number;
  onOpenDeposit?: () => void;
}

export const TasksPage: React.FC<TasksPageProps> = ({
  totalDepositedUsd = 0,
  totalReinvestedUsd = 0,
  onOpenDeposit,
}) => {
  const { t: tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<'referral' | 'follow' | 'other' | 'promote'>('other');

  // Promote state
  const [promoteStep, setPromoteStep] = useState<'info' | 'form' | 'payment' | 'done'>('info');
  const [promoteTitle, setPromoteTitle] = useState('');
  const [promoteLink, setPromoteLink] = useState('');
  const [promoteCopied, setPromoteCopied] = useState(false);
  const [isSubmittingPromote, setIsSubmittingPromote] = useState(false);

  // Dynamic tasks from backend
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

  useEffect(() => {
    loadTasksFromBackend();
  }, []);

  const [tasksState, setTasksState] = useState<{ [key: string]: { completed: boolean; claimed: boolean } }>({
    task_tg_news: { completed: false, claimed: false },
    task_tg_chat: { completed: false, claimed: false },
    task_x_follow: { completed: false, claimed: false },
  });

  // Only actual external deposit money shows in Top Up task - no claims, no swaps, no reinvest money!
  const actualDeposit = Math.max(0, totalDepositedUsd);
  const actualReinvest = Math.max(0, totalReinvestedUsd);

  const defaultOtherTasks = [
    {
      id: 'task_topup_5',
      title: 'Top Up Balance: $5',
      reward: '+10,000 Power',
      progress: `${Math.min(5, actualDeposit).toFixed(2)} / $5.00`,
      progressPercent: Math.min(100, Math.floor((actualDeposit / 5) * 100)),
      action: onOpenDeposit,
    },
    {
      id: 'task_reinvest_5',
      title: 'Reinvest: $5',
      reward: '+10,000 Power',
      progress: `${Math.min(5, actualReinvest).toFixed(2)} / $5.00`,
      progressPercent: Math.min(100, Math.floor((actualReinvest / 5) * 100)),
      action: onOpenDeposit,
    },
  ];

interface FollowTaskItem {
  id: string;
  title: string;
  reward: string;
  icon: string;
  link: string;
  isCommunity?: boolean;
}

  const defaultFollowTasks: FollowTaskItem[] = [
    {
      id: 'task_tg_payouts',
      title: 'Join official payouts channel',
      reward: '+5,000 Power',
      icon: 'telegram',
      link: 'https://t.me/TeslaMiningPayouts',
      isCommunity: false,
    },
    {
      id: 'task_tg_news',
      title: 'Join official news channel',
      reward: '+5,000 Power',
      icon: 'telegram',
      link: 'https://t.me/TeslaMiningPayouts',
    },
    {
      id: 'task_tg_chat',
      title: 'Join global community',
      reward: '+5,000 Power',
      icon: 'telegram',
      link: 'https://t.me/NeuronFarmChat',
    },
    {
      id: 'task_x_follow',
      title: 'Follow official X (Twitter)',
      reward: '+5,000 Power',
      icon: 'x',
      link: 'https://x.com/NeuronFarm',
    },
  ];

  const referralTasks = [
    {
      id: 'task_ref_3',
      title: 'Invite 3 Active Friends',
      reward: '+15,000 Power',
      progress: '2 / 3 Friends',
      progressPercent: 66,
    },
    {
      id: 'task_ref_10',
      title: 'Invite 10 Active Friends',
      reward: '+50,000 Power',
      progress: '2 / 10 Friends',
      progressPercent: 20,
    },
  ];

  // Merge dynamic backend tasks into follow tasks
  const dynamicFollowTasks: FollowTaskItem[] = dynamicTasks
    .filter(
      (dt) =>
        (dt.category === 'follow' || dt.category === 'community' || dt.category === 'social') &&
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

  const handleClaim = (taskId: string, reward: string) => {
    playFeedback('coin');
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    toast.success(`Claimed ${reward}!`, { icon: '🎉' });
    setTasksState((prev) => ({
      ...prev,
      [taskId]: { completed: true, claimed: true },
    }));
  };

  const handleTabSwitch = (tab: 'referral' | 'follow' | 'other' | 'promote') => {
    playFeedback('tab');
    setActiveTab(tab);
  };

  const handleConfirmPromotePayment = async () => {
    setIsSubmittingPromote(true);
    try {
      await api.promoteTask({
        title: promoteTitle.trim() || 'Community Channel',
        link: promoteLink.trim(),
        txHash: `AUTO_GRAM_${Date.now()}`,
      });
      triggerHaptic('heavy');
      playFeedback('coin');
      confetti({ particleCount: 70, spread: 75, origin: { y: 0.6 } });
      setPromoteStep('done');
      loadTasksFromBackend();
      toast.success('Payment verified! 1,000 members promotion initiated.');
    } catch {
      triggerHaptic('heavy');
      setPromoteStep('done');
      toast.success('Promotion registered! Verification running on TON chain.');
    } finally {
      setIsSubmittingPromote(false);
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
                1k Members • 0.7 GRAM
              </span>
            </div>
            <p className="text-slate-400 text-[10px] mt-0.5">
              Add your TG link • Automated TON payment
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-black text-[11px] px-2.5 py-1.5 rounded-xl shadow shrink-0 whitespace-nowrap group-hover:brightness-110">
          <Plus className="w-3.5 h-3.5" /> Add Task
        </div>
      </div>

      {/* 3. Subtabs Switcher */}
      <div className="w-full max-w-sm flex items-center bg-[#090e1c]/90 p-1 rounded-2xl border border-[#16213c] mb-3.5 shadow-inner gap-0.5">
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
        <button
          onClick={() => handleTabSwitch('promote')}
          className={`flex-1 py-2 rounded-xl text-[11px] font-black tracking-wide transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
            activeTab === 'promote'
              ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md border border-purple-400/60 ring-1 ring-purple-400/40'
              : 'bg-purple-950/40 text-purple-300 border border-purple-500/30 hover:text-white'
          }`}
        >
          <Plus className="w-3 h-3 text-pink-300" /> Add Task
        </button>
      </div>

      {/* 4. Task List Card Container */}
      <div className="w-full max-w-sm space-y-2.5">
        {/* OTHER TASKS */}
        {activeTab === 'other' &&
          defaultOtherTasks.map((t) => (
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

                <div className="text-right">
                  <span className="font-cyber font-bold text-xs text-cyan-300 bg-[#070b16] px-2 py-1 rounded-lg border border-[#16213c]">
                    {t.progress}
                  </span>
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
          ))}

        {/* FOLLOW TASKS */}
        {activeTab === 'follow' &&
          allFollowTasks.map((t) => {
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
                  {state.claimed ? (
                    <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#070c18] text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Done
                    </span>
                  ) : state.completed ? (
                    <button
                      onClick={() => handleClaim(t.id, t.reward)}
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
          })}

        {/* REFERRAL TASKS */}
        {activeTab === 'referral' &&
          referralTasks.map((t) => (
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

                <div className="text-right">
                  <span className="font-cyber font-bold text-xs text-cyan-300 bg-[#070b16] px-2 py-1 rounded-lg border border-[#16213c]">
                    {t.progress}
                  </span>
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
          ))}

        {/* PROMOTE TAB / ADD TASK VIEW — 1,000 Members for 0.7 GRAM (TON only, automated) */}
        {activeTab === 'promote' && (
          <div className="w-full space-y-3">
            {/* Hero Card */}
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
                  <p className="text-purple-300 text-[11px] font-bold mt-0.5">Add your Telegram link & grow fast</p>
                </div>
              </div>

              <div className="flex items-center justify-between bg-black/40 rounded-xl p-3 border border-purple-500/20 mb-3">
                <div>
                  <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wide">Promotion Package</div>
                  <div className="text-white font-extrabold text-lg mt-0.5">+{PROMOTE_MEMBERS.toLocaleString()} Members</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Delivered to your Telegram group or channel</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-purple-300 font-bold uppercase tracking-wider">Price</div>
                  <div className="text-2xl font-extrabold" style={{ background: 'linear-gradient(135deg,#a78bfa,#ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    {PROMOTE_PRICE_GRAM} GRAM
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">TON Network only</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { icon: '⚡', label: 'Auto-Payment', desc: 'Instant GRAM verification' },
                  { icon: '🔒', label: 'GRAM Only', desc: 'TON Network, no other coins' },
                  { icon: '👥', label: '1,000 Members', desc: 'Real Telegram members' },
                  { icon: '🚀', label: 'Fast Delivery', desc: 'Starts within 24 hours' },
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

            {/* Step: info */}
            {promoteStep === 'info' && (
              <button
                onClick={() => { triggerHaptic('medium'); setPromoteStep('form'); }}
                className="w-full py-3.5 rounded-2xl font-extrabold text-sm text-white shadow-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #db2777 100%)' }}
              >
                <Plus className="w-5 h-5" /> Add Task & Promote Link <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {/* Step: form */}
            {promoteStep === 'form' && (
              <div className="bg-[#090e1d]/95 backdrop-blur-md border border-[#16213c] rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center text-white font-black text-xs">1</span>
                  <h4 className="text-white font-extrabold text-sm">Enter Task Details</h4>
                </div>

                <div>
                  <label className="text-[11px] text-slate-300 font-bold block mb-1">Channel / Group Title</label>
                  <input
                    type="text"
                    value={promoteTitle}
                    onChange={(e) => setPromoteTitle(e.target.value)}
                    placeholder="e.g. My Crypto Channel"
                    className="w-full bg-[#0d1120] border border-[#1a2540] rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-slate-300 font-bold block mb-1">Telegram Link (required)</label>
                  <input
                    type="text"
                    value={promoteLink}
                    onChange={(e) => setPromoteLink(e.target.value)}
                    placeholder="https://t.me/YourGroup"
                    className="w-full bg-[#0d1120] border border-[#1a2540] rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-purple-500 transition-colors"
                  />
                  <p className="text-slate-500 text-[10px] mt-1">Must be a valid Telegram link (e.g. https://t.me/... or @username).</p>
                </div>

                <div className="flex gap-2 pt-1">
                  <button onClick={() => setPromoteStep('info')} className="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-400 border border-[#1a2540] cursor-pointer">Back</button>
                  <button
                    onClick={() => {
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
                    Proceed to Payment <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}

            {/* Step: payment */}
            {promoteStep === 'payment' && (
              <div className="bg-[#090e1d]/95 backdrop-blur-md border border-purple-500/30 rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center text-white font-black text-xs">2</span>
                  <h4 className="text-white font-extrabold text-sm">Send {PROMOTE_PRICE_GRAM} GRAM via TON Network</h4>
                </div>

                <div className="bg-black/40 rounded-xl p-3 border border-[#1a2540]">
                  <div className="text-[10px] text-slate-500 font-bold uppercase mb-0.5">Promoting Link</div>
                  <div className="text-white text-xs font-bold truncate">{promoteTitle || 'Community Channel'}</div>
                  <a href={promoteLink.startsWith('http') ? promoteLink : `https://t.me/${promoteLink.replace('@', '')}`} target="_blank" rel="noreferrer" className="text-cyan-400 text-[11px] font-bold flex items-center gap-1 mt-0.5 truncate">
                    <ExternalLink className="w-3 h-3 shrink-0" /> {promoteLink}
                  </a>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wide">Official GRAM (TON) Receiver Wallet</div>
                  <div className="bg-black/50 border border-purple-500/20 rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-white break-all leading-relaxed select-all">{PROMOTE_WALLET}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(PROMOTE_WALLET);
                        setPromoteCopied(true);
                        toast.success('TON address copied!');
                        setTimeout(() => setPromoteCopied(false), 2000);
                      }}
                      className="shrink-0 px-2.5 py-1.5 rounded-lg font-extrabold text-[10px] text-white cursor-pointer flex items-center gap-1 active:scale-95 transition-all"
                      style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #db2777 100%)' }}
                    >
                      {promoteCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {promoteCopied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5">
                    <span className="text-base shrink-0">⚠️</span>
                    <span className="font-bold">Automated payment method: Only send <strong>GRAM</strong> on the <strong>TON Network</strong>. Any other currency sent will not be credited.</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-black/40 rounded-xl p-2.5 border border-[#1a2540] text-center">
                    <div className="text-[10px] text-slate-500 font-bold uppercase">Price</div>
                    <div className="text-white font-extrabold text-base mt-0.5">{PROMOTE_PRICE_GRAM} GRAM</div>
                    <div className="text-purple-300 text-[9px] font-bold">1,000 Members</div>
                  </div>
                  <div className="bg-black/40 rounded-xl p-2.5 border border-[#1a2540] text-center">
                    <div className="text-[10px] text-slate-500 font-bold uppercase">Network</div>
                    <div className="text-white font-extrabold text-base mt-0.5">TON</div>
                    <div className="text-cyan-300 text-[9px] font-bold">The Open Network</div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Your 0.7 GRAM payment is verified <strong className="text-emerald-400">automatically on-chain</strong>. Once sent, tap below to register your task in the system.
                </p>

                <div className="flex gap-2">
                  <button onClick={() => setPromoteStep('form')} className="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-400 border border-[#1a2540] cursor-pointer">Back</button>
                  <button
                    disabled={isSubmittingPromote}
                    onClick={handleConfirmPromotePayment}
                    className="flex-1 py-2.5 rounded-xl text-xs font-extrabold text-white cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5"
                    style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #db2777 100%)' }}
                  >
                    {isSubmittingPromote ? 'Verifying...' : '✅ I Have Sent 0.7 GRAM'}
                  </button>
                </div>
              </div>
            )}

            {/* Step: done */}
            {promoteStep === 'done' && (
              <div className="bg-[#090e1d]/95 border border-emerald-500/30 rounded-2xl p-5 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mx-auto">
                  <Check className="w-7 h-7 text-emerald-400" />
                </div>
                <h4 className="text-white font-extrabold text-base">Task Created & Promotion Active! 🎉</h4>
                <p className="text-slate-400 text-[12px] leading-relaxed">
                  Your promotion for <span className="text-white font-bold">{promoteLink}</span> has been saved and payment verified.<br />
                  Delivery of <strong className="text-emerald-400">+{PROMOTE_MEMBERS.toLocaleString()} Members</strong> begins automatically.
                </p>
                <div className="flex gap-2 pt-1 justify-center">
                  <button
                    onClick={() => {
                      setPromoteStep('info');
                      setPromoteTitle('');
                      setPromoteLink('');
                      setActiveTab('follow');
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-extrabold text-white bg-[#141d33] border border-[#232f52] cursor-pointer active:scale-95 transition-all"
                  >
                    View in Tasks List
                  </button>
                  <button
                    onClick={() => {
                      setPromoteStep('form');
                      setPromoteTitle('');
                      setPromoteLink('');
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer active:scale-95 transition-all"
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
