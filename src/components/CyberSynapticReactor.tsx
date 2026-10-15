import React from 'react';
import { Cpu, Zap, Activity, Sparkles, Brain } from 'lucide-react';
import { triggerHaptic } from '../utils/telegram';

interface CyberSynapticReactorProps {
  power: number;
  liveTokens: number;
  isActive: boolean;
  onTap?: () => void;
}

export const CyberSynapticReactor: React.FC<CyberSynapticReactorProps> = ({
  power,
  liveTokens,
  isActive,
  onTap,
}) => {
  const handleTap = () => {
    triggerHaptic('light');
    onTap?.();
  };

  return (
    <div
      onClick={handleTap}
      className="flex-1 w-full flex flex-col items-center justify-center select-none cursor-pointer py-1 my-auto"
    >
      {/* 1. Cybernetic Synaptic Reactor Core Centerpiece */}
      <div
        className="relative flex items-center justify-center my-2 shrink-0 transition-transform active:scale-95 duration-150"
        style={{ width: '230px', height: '230px' }}
      >
        {/* Ambient Pulsing Aura Behind Nucleus */}
        <div
          className="absolute inset-0 rounded-full blur-[40px] pointer-events-none transition-opacity duration-500"
          style={{
            background: isActive
              ? 'radial-gradient(circle, rgba(56,189,248,0.75) 0%, rgba(168,85,247,0.55) 45%, transparent 75%)'
              : 'radial-gradient(circle, rgba(56,189,248,0.25) 0%, transparent 70%)',
            opacity: isActive ? 0.9 : 0.4,
          }}
        />

        {/* Outer Synaptic Dashed Spinning Ring */}
        <div
          className={`absolute inset-0 rounded-full border-2 border-dashed border-cyan-400/50 ${
            isActive ? 'animate-[spin_24s_linear_infinite]' : ''
          }`}
          style={{
            filter: 'drop-shadow(0 0 10px rgba(56, 189, 248, 0.5))',
          }}
        />

        {/* Counter-Rotating Orbital Ring with Satellite Energy Nodes */}
        <div
          className={`absolute inset-2.5 rounded-full border border-purple-500/50 ${
            isActive ? 'animate-[spin_14s_linear_infinite_reverse]' : ''
          }`}
        >
          <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-cyan-300 shadow-[0_0_12px_#38bdf8]" />
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-purple-400 shadow-[0_0_12px_#c084fc]" />
          <div className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-emerald-300 shadow-[0_0_10px_#34d399]" />
          <div className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-amber-300 shadow-[0_0_10px_#f59e0b]" />
        </div>

        {/* 3D Tilted Elliptical Quantum Orbit Rings */}
        <div
          className={`absolute w-52 h-24 rounded-[100%] border-2 border-cyan-400/50 pointer-events-none ${
            isActive ? 'animate-[spin_10s_linear_infinite]' : ''
          }`}
          style={{
            transform: 'rotateX(65deg) rotateZ(35deg)',
            filter: 'drop-shadow(0 0 8px rgba(6, 182, 212, 0.7))',
          }}
        />
        <div
          className={`absolute w-52 h-24 rounded-[100%] border-2 border-purple-400/50 pointer-events-none ${
            isActive ? 'animate-[spin_12s_linear_infinite_reverse]' : ''
          }`}
          style={{
            transform: 'rotateX(65deg) rotateZ(-35deg)',
            filter: 'drop-shadow(0 0 8px rgba(168, 85, 247, 0.7))',
          }}
        />

        {/* Central Glowing 3D Glassmorphic Neural Sphere with Real Plasma Texture */}
        <div
          className={`relative z-10 rounded-full border-2 border-cyan-300/80 shadow-[0_0_40px_rgba(56,189,248,0.7),inset_0_2px_8px_rgba(255,255,255,0.7)] flex flex-col items-center justify-center text-center p-3 overflow-hidden ${
            isActive ? 'animate-pulse' : ''
          }`}
          style={{
            width: '168px',
            height: '168px',
          }}
        >
          {/* Real High-Definition Neural Plasma Artwork */}
          <div
            className="absolute inset-0 bg-cover bg-center filter contrast-125 brightness-110 scale-125 animate-[spin_50s_linear_infinite]"
            style={{
              backgroundImage: `url('/neural_3d_brain.jpg')`,
            }}
          />

          {/* Glossy Spherical Glass Sheen & Refraction */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 35% 25%, rgba(255,255,255,0.55) 0%, rgba(56,189,248,0.2) 40%, rgba(3,7,18,0.75) 85%)',
            }}
          />

          {/* Synapse Core Icon */}
          <div className="relative z-20 mb-1">
            <Cpu className="w-8 h-8 sm:w-9 sm:h-9 text-cyan-200 drop-shadow-[0_0_14px_#38bdf8]" />
            {isActive && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            )}
          </div>

          <span className="relative z-20 text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-cyan-100 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            {isActive ? 'SYNAPSE ACTIVE' : 'CORE IDLE'}
          </span>

          <span className="relative z-20 text-xs sm:text-sm font-mono font-black text-emerald-300 flex items-center gap-1 mt-0.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-emerald-400 text-emerald-400" />
            +{power.toLocaleString()} TH/s
          </span>

          <span className="relative z-20 text-[9px] sm:text-[10px] font-bold text-slate-200 mt-0.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
            1.43% Daily Yield
          </span>
        </div>
      </div>

      {/* 2. Live Odometer Reward Accumulator */}
      <div className="flex flex-col items-center text-center mt-1.5 mb-1 shrink-0">
        <p className="text-[10px] sm:text-[11px] font-black text-slate-300 uppercase tracking-[0.18em] flex items-center gap-1 drop-shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> MINED TOKEN ACCUMULATOR
        </p>

        <div className="flex items-baseline justify-center gap-1 mt-0.5">
          <span className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight drop-shadow-[0_2px_12px_rgba(56,189,248,0.5)]">
            {Math.floor(liveTokens).toLocaleString()}
          </span>
          <span className="text-lg sm:text-xl font-black text-cyan-300 font-mono drop-shadow-[0_2px_8px_rgba(56,189,248,0.6)]">
            {(liveTokens % 1).toFixed(5).substring(1)}
          </span>
          <span className="text-xs sm:text-sm font-black text-purple-300 uppercase ml-1 tracking-wider drop-shadow-[0_2px_8px_rgba(168,85,247,0.5)]">
            NEURON
          </span>
        </div>

        <div className="bg-[#090e20]/90 border border-cyan-500/40 px-3.5 py-1 rounded-full text-[10px] sm:text-xs font-mono font-bold text-cyan-300 mt-1 shadow-[0_4px_12px_rgba(0,0,0,0.5)] backdrop-blur-sm">
          ≈ ${(liveTokens / 10000).toFixed(4)} USD
        </div>
      </div>
    </div>
  );
};
