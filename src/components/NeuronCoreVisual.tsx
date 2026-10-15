import React from 'react';
import { ArrowRight, Brain, Zap, Sparkles } from 'lucide-react';

interface NeuronCoreVisualProps {
  currentTier: number;
  onNextTier: () => void;
  isRunning: boolean;
}

export const NeuronCoreVisual: React.FC<NeuronCoreVisualProps> = ({
  currentTier,
  onNextTier,
  isRunning,
}) => {
  const tiers = [
    {
      name: 'NEURAL CORTEX V3',
      color: '#10b981', // Emerald
      glow: 'rgba(16, 185, 129, 0.4)',
      accent: '#06b6d4', // Cyan
      subtext: 'Bioluminescent Synaptic Matrix',
    },
    {
      name: 'QUANTUM SYNAPSE X',
      color: '#8b5cf6', // Purple
      glow: 'rgba(139, 92, 246, 0.4)',
      accent: '#ec4899', // Pink
      subtext: 'Superconducting Qubit Network',
    },
    {
      name: 'DEEP AGI NEURAL CLUSTER',
      color: '#f59e0b', // Amber/Gold
      glow: 'rgba(245, 158, 11, 0.4)',
      accent: '#ef4444', // Red/Orange
      subtext: 'Autonomous Neuromorphic Cluster',
    },
  ];

  const active = tiers[currentTier % tiers.length];

  return (
    <div className="relative w-full flex items-center justify-center my-auto min-h-[180px] max-h-[250px] flex-1">
      {/* Central 3D Holographic Neural Core */}
      <div className="relative w-48 h-48 sm:w-56 sm:h-56 flex items-center justify-center">
        {/* Ambient Neural Aura Glow */}
        <div
          className={`absolute inset-0 rounded-full blur-2xl transition-all duration-700 ${
            isRunning ? 'opacity-60 scale-105' : 'opacity-25'
          }`}
          style={{ backgroundColor: active.color }}
        />

        {/* Outer Synaptic Orbital Ring 1 */}
        <div
          className={`absolute inset-1 rounded-full border border-dashed transition-all duration-700 ${
            isRunning ? 'animate-spin-slow' : 'opacity-40'
          }`}
          style={{
            borderColor: `${active.accent}60`,
            animationDuration: '28s',
          }}
        >
          {/* Synaptic Knobs / Nodes on Ring */}
          <div
            className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full shadow-lg"
            style={{ backgroundColor: active.accent, boxShadow: `0 0 10px ${active.accent}` }}
          />
          <div
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full shadow-lg"
            style={{ backgroundColor: active.color, boxShadow: `0 0 10px ${active.color}` }}
          />
        </div>

        {/* Outer Synaptic Orbital Ring 2 (Counter-Rotating) */}
        <div
          className={`absolute inset-5 rounded-full border border-dotted transition-all duration-700 ${
            isRunning ? 'animate-spin-reverse' : 'opacity-30'
          }`}
          style={{
            borderColor: `${active.color}50`,
            animationDuration: '18s',
          }}
        >
          <div
            className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 rounded-full shadow-lg"
            style={{ backgroundColor: active.color, boxShadow: `0 0 8px ${active.color}` }}
          />
          <div
            className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-2 rounded-full shadow-lg"
            style={{ backgroundColor: active.accent, boxShadow: `0 0 8px ${active.accent}` }}
          />
        </div>

        {/* Inner Bio-Digital Neural Core Sphere */}
        <div
          className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center p-3 shadow-2xl backdrop-blur-md border transition-all"
          style={{
            background: `radial-gradient(circle, #0e1320 0%, #06080e 85%, #020306 100%)`,
            borderColor: `${active.color}40`,
            boxShadow: isRunning ? `0 0 30px ${active.glow}, inset 0 0 20px ${active.glow}` : 'none',
          }}
        >
          {/* Pulsing Synaptic Brain Icon */}
          <div className="relative">
            <Brain
              className={`w-12 h-12 transition-transform duration-500 ${
                isRunning ? 'animate-pulse scale-105' : 'opacity-70'
              }`}
              style={{ color: active.color }}
            />
            {isRunning && (
              <Sparkles
                className="w-4 h-4 absolute -top-1 -right-1 text-white animate-spin"
                style={{ animationDuration: '4s' }}
              />
            )}
          </div>

          {/* Synapse Label */}
          <span className="text-[9px] font-mono font-bold tracking-widest uppercase mt-1 text-white/90">
            {isRunning ? 'SYNAPSE FIRING' : 'IDLE STATE'}
          </span>
        </div>

        {/* Holographic Synaptic Connecting Lines (Axons) */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="70" fill="none" stroke={active.color} strokeWidth="0.5" strokeDasharray="3,3" opacity="0.4" />
          <line x1="40" y1="100" x2="160" y2="100" stroke={active.accent} strokeWidth="0.7" opacity={isRunning ? "0.6" : "0.2"} />
          <line x1="100" y1="40" x2="100" y2="160" stroke={active.color} strokeWidth="0.7" opacity={isRunning ? "0.6" : "0.2"} />
        </svg>
      </div>

      {/* Right Arrow Button to Switch Neuron Model */}
      <button
        onClick={onNextTier}
        className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#181a22]/90 border border-[#2e3343] flex items-center justify-center text-slate-300 hover:text-white active:scale-90 transition-all shadow-xl z-10"
        title="Switch Neural Matrix"
      >
        <ArrowRight className="w-4 h-4 stroke-[2.5px]" />
      </button>

      {/* Current Model Badge */}
      <div className="absolute bottom-0 text-center">
        <span className="text-[10px] font-mono tracking-wider font-bold text-slate-400">
          {active.name}
        </span>
      </div>
    </div>
  );
};
