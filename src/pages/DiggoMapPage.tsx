import React from 'react';
import { Map, Pickaxe, Lock, CheckCircle2, Sparkles, Gem } from 'lucide-react';

export const DiggoMapPage: React.FC = () => {
  const levels = [
    { level: 1, name: 'Crystal Surface', depth: '100m', reward: '+10 NEURON', unlocked: true },
    { level: 2, name: 'Amber Shaft', depth: '250m', reward: '+25 NEURON', unlocked: true },
    { level: 3, name: 'Sapphire Cavern', depth: '500m', reward: '+50 NEURON', unlocked: true },
    { level: 4, name: 'Ruby Deep Pod', depth: '850m', reward: '+100 NEURON', unlocked: false },
    { level: 5, name: 'Obsidian Core', depth: '1,500m', reward: '+250 NEURON', unlocked: false },
    { level: 54, name: 'Grand Synapse Vault', depth: '10,000m', reward: '+10,000 NEURON', unlocked: false },
  ];

  return (
    <div className="flex-1 flex flex-col px-4 pt-2 pb-2 max-w-md mx-auto w-full select-none text-white overflow-y-auto">
      {/* Title */}
      <h1 className="text-xl font-black text-center text-white mb-3 tracking-tight font-sans drop-shadow-md">
        Mining Map & Depths
      </h1>

      {/* Progress banner */}
      <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3.5 flex items-center justify-between mb-3 shadow-lg">
        <div>
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Current Depth</span>
          <span className="text-xl font-black text-[#facc15] font-sans">Level 3 • 500m</span>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
          <Gem className="w-5 h-5" />
        </div>
      </div>

      {/* Level Roadmap Cards */}
      <div className="space-y-2.5">
        {levels.map((lvl) => (
          <div
            key={lvl.level}
            className={`p-3.5 rounded-2xl border flex items-center justify-between shadow-md transition-all ${
              lvl.unlocked
                ? 'bg-[#181e33] border-[#2b3759]'
                : 'bg-[#101422]/60 border-[#1c2438] opacity-70'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs ${
                  lvl.unlocked
                    ? 'bg-gradient-to-tr from-[#fef08a] to-[#ca8a04] text-slate-950 shadow-md'
                    : 'bg-[#1a2136] text-slate-500 border border-[#26304d]'
                }`}
              >
                {lvl.unlocked ? <Pickaxe className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-white font-sans">{lvl.name}</h3>
                  <span className="text-[9px] px-1.5 rounded-full bg-[#253150] text-slate-300 font-mono">
                    Lvl {lvl.level}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono block">Depth: {lvl.depth}</span>
              </div>
            </div>

            <span className="text-xs font-black text-[#facc15] font-mono">
              {lvl.reward}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
