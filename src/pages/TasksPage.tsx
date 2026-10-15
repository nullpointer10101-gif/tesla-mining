import React, { useState } from 'react';
import { Cpu, Send, Users, Sparkles, Check, Zap, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic } from '../utils/telegram';
import { playFeedback } from '../services/sound';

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
  const [activeTab, setActiveTab] = useState<'referral' | 'follow' | 'other'>('other');

  const [tasksState, setTasksState] = useState<{ [key: string]: { completed: boolean; claimed: boolean } }>({
    task_tg_news: { completed: false, claimed: false },
    task_tg_chat: { completed: false, claimed: false },
    task_x_follow: { completed: false, claimed: false },
  });

  // Only actual external deposit money shows in Top Up task - no claims, no swaps, no reinvest money!
  const actualDeposit = Math.max(0, totalDepositedUsd);
  const actualReinvest = Math.max(0, totalReinvestedUsd);

  const otherTasks = [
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

  const followTasks = [
    {
      id: 'task_tg_payouts',
      title: 'Join official payouts channel',
      reward: '+5,000 Power',
      icon: 'telegram',
      link: 'https://t.me/TeslaMiningPayouts',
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

  const handleTabSwitch = (tab: 'referral' | 'follow' | 'other') => {
    playFeedback('tab');
    setActiveTab(tab);
  };

  return (
    <div className="w-full max-w-sm mx-auto px-1 py-1 flex flex-col items-center select-none">
      {/* 1. Header Title */}
      <h1 className="text-xl font-extrabold text-white text-center mb-3.5 tracking-wide drop-shadow-sm font-sans">
        {tr.tasksTitle || 'Tasks'}
      </h1>

      {/* 2. Subtabs Switcher */}
      <div className="w-full max-w-sm flex items-center bg-[#090e1c]/90 p-1 rounded-2xl border border-[#16213c] mb-3.5 shadow-inner">
        <button
          onClick={() => handleTabSwitch('referral')}
          className={`flex-1 py-2 rounded-xl text-xs font-black tracking-wide transition-all cursor-pointer ${
            activeTab === 'referral'
              ? 'bg-[#141d33] text-white shadow-sm border border-[#232f52]'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {tr.tabReferral || 'Referral'}
        </button>
        <button
          onClick={() => handleTabSwitch('follow')}
          className={`flex-1 py-2 rounded-xl text-xs font-black tracking-wide transition-all cursor-pointer ${
            activeTab === 'follow'
              ? 'bg-[#141d33] text-white shadow-sm border border-[#232f52]'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {tr.tabFollow || 'Follow'}
        </button>
        <button
          onClick={() => handleTabSwitch('other')}
          className={`flex-1 py-2 rounded-xl text-xs font-black tracking-wide transition-all cursor-pointer ${
            activeTab === 'other'
              ? 'bg-[#141d33] text-white shadow-sm border border-[#232f52]'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {tr.tabOther || 'Other'}
        </button>
      </div>

      {/* 3. Task List Card Container */}
      <div className="w-full max-w-sm space-y-2.5">
        {/* OTHER TASKS */}
        {activeTab === 'other' &&
          otherTasks.map((t) => (
            <div
              key={t.id}
              className="bg-[#090e1d]/95 backdrop-blur-md border border-[#16213c] rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-xl transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {/* Glowing Squircle Badge */}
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
          followTasks.map((t) => {
            const state = tasksState[t.id] || { completed: false, claimed: false };
            return (
              <div
                key={t.id}
                className="bg-[#090e1d]/95 backdrop-blur-md border border-[#16213c] rounded-2xl p-3.5 flex items-center justify-between shadow-xl transition-all"
              >
                <div className="flex items-center gap-3">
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

                {/* Action Button: Start or Claim */}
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
      </div>
    </div>
  );
};

