import React from 'react';
import { useGame } from '../context/GameContext';
import { Play, Send, ClipboardCheck, Pickaxe, Users, Share2, Check } from 'lucide-react';
import toast from 'react-hot-toast';

export const DiggoTasksPage: React.FC = () => {
  const { completeTask } = useGame();

  const handleAction = (taskId: string, link?: string) => {
    if (link) {
      window.open(link, '_blank');
    }
    toast.success('Task verification completed!');
    completeTask(taskId);
  };

  return (
    <div className="flex-1 flex flex-col px-4 pt-2 pb-2 max-w-md mx-auto w-full select-none text-white overflow-y-auto">
      {/* Title */}
      <h1 className="text-xl font-black text-center text-white mb-3 tracking-tight font-sans drop-shadow-md">
        Tasks
      </h1>

      {/* List of Task Cards matching Screenshot 2 */}
      <div className="flex flex-col gap-2.5 pb-2">
        {/* 1. Watch Ad */}
        <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            {/* YouTube Red Squircle */}
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#dc2626] to-[#ef4444] border border-[#f87171] flex items-center justify-center text-white shadow-md shrink-0">
              <Play className="w-5 h-5 fill-white ml-0.5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white font-sans">Watch Ad</h3>
              <p className="text-[10px] text-slate-400">Up to 4 rewards every 24 hours</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[10px]">🪙</span>
                <span className="text-xs font-black text-[#facc15] font-sans">+10 NEURON</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <span className="text-[10px] font-mono text-slate-400 font-bold">0/4</span>
            <button
              onClick={() => handleAction('watch_ad')}
              className="py-1 px-4 rounded-xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#eab308] border border-[#fef9c3] text-black font-black text-xs shadow-md active:scale-95 transition-transform"
            >
              Watch
            </button>
          </div>
        </div>

        {/* 2. Join Community */}
        <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            {/* Telegram Blue Squircle */}
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0284c7] to-[#38bdf8] border border-[#7dd3fc] flex items-center justify-center text-white shadow-md shrink-0">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white font-sans">Join community</h3>
              <p className="text-[10px] text-slate-400">Get the latest news</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[10px]">🪙</span>
                <span className="text-xs font-black text-[#facc15] font-sans">+30 NEURON</span>
              </div>
            </div>
          </div>

          <div className="bg-[#0b0e1a] border border-[#1d263e] rounded-xl px-2.5 py-1 text-center">
            <span className="text-[9px] text-slate-400 font-bold block leading-none">Next reward in</span>
            <span className="text-xs font-mono font-bold text-[#facc15]">05:45:37</span>
          </div>
        </div>

        {/* 3. React to Latest Post */}
        <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0284c7] to-[#38bdf8] border border-[#7dd3fc] flex items-center justify-center text-white shadow-md shrink-0">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white font-sans">React to our latest post</h3>
              <p className="text-[10px] text-slate-400">React in our community - every 12 hours</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[10px]">🪙</span>
                <span className="text-xs font-black text-[#facc15] font-sans">+5 NEURON</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <span className="text-[10px] font-mono text-slate-400 font-bold">0/1</span>
            <button
              onClick={() => handleAction('react_post', 'https://t.me')}
              className="py-1 px-2.5 rounded-xl bg-gradient-to-b from-[#38bdf8] via-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] text-white font-black text-[11px] shadow-md active:scale-95 transition-transform"
            >
              Open community
            </button>
          </div>
        </div>

        {/* 4. Daily Check-in */}
        <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            {/* Clipboard Blue Squircle */}
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#2563eb] to-[#60a5fa] border border-[#93c5fd] flex items-center justify-center text-white shadow-md shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white font-sans">Daily Check-in</h3>
              <p className="text-[10px] text-slate-400">Log in to the app</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[10px]">🪙</span>
                <span className="text-xs font-black text-[#facc15] font-sans">+10 NEURON</span>
              </div>
            </div>
          </div>

          <div className="bg-[#0b0e1a] border border-[#1d263e] rounded-xl px-2.5 py-1 text-center">
            <span className="text-[9px] text-slate-400 font-bold block leading-none">Next reward in</span>
            <span className="text-xs font-mono font-bold text-[#facc15]">05:45:22</span>
          </div>
        </div>

        {/* 5. Reach a New Level */}
        <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            {/* Pickaxe Purple Squircle */}
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#9333ea] to-[#c084fc] border border-[#d8b4fe] flex items-center justify-center text-white shadow-md shrink-0">
              <Pickaxe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white font-sans">Reach a new level</h3>
              <p className="text-[10px] text-slate-400">Unlock level 54 on the map</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[10px]">🪙</span>
                <span className="text-xs font-black text-[#facc15] font-sans">+10 NEURON</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <span className="text-[10px] font-mono text-slate-400 font-bold">0/1</span>
            <button
              onClick={() => handleAction('reach_level')}
              className="py-1 px-4 rounded-xl bg-gradient-to-b from-[#38bdf8] via-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] text-white font-black text-xs shadow-md active:scale-95 transition-transform"
            >
              GO
            </button>
          </div>
        </div>

        {/* 6. Invite 3 Friends */}
        <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            {/* Friends Purple Squircle */}
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#9333ea] to-[#c084fc] border border-[#d8b4fe] flex items-center justify-center text-white shadow-md shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white font-sans">Invite 3 Friends</h3>
              <p className="text-[10px] text-slate-400">Invite 3 friends to join Neuron cluster</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[10px]">🪙</span>
                <span className="text-xs font-black text-[#facc15] font-sans">+150 NEURON</span>
              </div>
            </div>
          </div>

          {/* Claimed pill */}
          <div className="px-3 py-1.5 rounded-xl bg-[#1a233a] border border-[#29385c] text-emerald-400 font-bold text-xs flex items-center gap-1">
            <span>Claimed</span>
            <Check className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* 7. Follow on X */}
        <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            {/* X Black Squircle */}
            <div className="w-11 h-11 rounded-2xl bg-[#0f172a] border border-[#334155] flex items-center justify-center text-white shadow-md shrink-0 font-black text-sm">
              𝕏
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white font-sans">Follow on X</h3>
              <p className="text-[10px] text-slate-400">Follow @neurontoken on X</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[10px]">🪙</span>
                <span className="text-xs font-black text-[#facc15] font-sans">+5 NEURON</span>
              </div>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-[#1a233a] border border-[#29385c] text-emerald-400 font-bold text-xs flex items-center gap-1">
            <span>Claimed</span>
            <Check className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>
    </div>
  );
};
