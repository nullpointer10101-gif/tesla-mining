import React from 'react';

interface FloatingNeuronMatrixProps {
  power: number;
  isActive: boolean;
}

export const FloatingNeuronMatrix: React.FC<FloatingNeuronMatrixProps> = ({
  power,
  isActive,
}) => {
  return (
    <div className="relative w-full max-w-[320px] h-[250px] flex items-center justify-center my-auto select-none pointer-events-none">
      {/* 1. Deep Celestial Ambient Glow Behind Nucleus */}
      <div
        className="absolute w-64 h-64 rounded-full blur-[65px] pointer-events-none"
        style={{
          background: isActive
            ? 'radial-gradient(circle, rgba(56, 189, 248, 0.5) 0%, rgba(168, 85, 247, 0.4) 40%, transparent 75%)'
            : 'radial-gradient(circle, rgba(100, 116, 139, 0.25) 0%, transparent 70%)',
        }}
      />

      {/* 2. Outer Synaptic Energy Field Ring */}
      <div
        className={`absolute w-56 h-56 rounded-full border border-cyan-400/30 ${
          isActive ? 'animate-[spin_20s_linear_infinite]' : ''
        }`}
        style={{
          borderTopColor: '#38bdf8',
          borderBottomColor: '#c084fc',
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          filter: 'drop-shadow(0 0 10px rgba(56, 189, 248, 0.6))',
        }}
      />

      {/* 3. Counter-Rotating Neural Ring with Synapse Nodes */}
      <div
        className={`absolute w-44 h-44 rounded-full border border-purple-500/40 ${
          isActive ? 'animate-[spin_14s_linear_infinite_reverse]' : ''
        }`}
        style={{
          borderLeftColor: '#f472b6',
          borderRightColor: '#38bdf8',
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
        }}
      >
        {/* Orbital Synaptic Nodes */}
        <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-cyan-300 shadow-[0_0_12px_#38bdf8]" />
        <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-purple-400 shadow-[0_0_12px_#c084fc]" />
        <div className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-yellow-300 shadow-[0_0_8px_#fde047]" />
        <div className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7]" />
      </div>

      {/* 4. Elliptical 3D Quantum Synaptic Orbit Rings */}
      <div
        className={`absolute w-52 h-26 rounded-[100%] border-2 border-cyan-400/50 ${
          isActive ? 'animate-[spin_9s_linear_infinite]' : ''
        }`}
        style={{
          transform: 'rotateX(65deg) rotateZ(35deg)',
          filter: 'drop-shadow(0 0 8px rgba(6, 182, 212, 0.7))',
        }}
      />
      <div
        className={`absolute w-52 h-26 rounded-[100%] border-2 border-purple-400/50 ${
          isActive ? 'animate-[spin_11s_linear_infinite_reverse]' : ''
        }`}
        style={{
          transform: 'rotateX(65deg) rotateZ(-35deg)',
          filter: 'drop-shadow(0 0 8px rgba(168, 85, 247, 0.7))',
        }}
      />

      {/* 5. Central Bio-Neuron Plasma Core with Real Neural Texture */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        {/* Outer Pulsing Nucleus Shell */}
        <div
          className={`w-32 h-32 rounded-full relative flex items-center justify-center overflow-hidden shadow-[0_0_45px_rgba(56,189,248,0.6),inset_0_2px_8px_rgba(255,255,255,0.7)] border-2 border-cyan-400/60 ${
            isActive ? 'animate-pulse' : ''
          }`}
        >
          {/* Real High-Resolution Neural Plasma Texture inside Nucleus */}
          <div
            className="absolute inset-0 bg-cover bg-center filter contrast-125 brightness-110 scale-125 animate-[spin_40s_linear_infinite]"
            style={{
              backgroundImage: `url('/neural_3d_brain.jpg')`,
            }}
          />

          {/* Glossy Spherical Glass Sheen & Refraction */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: 'radial-gradient(circle at 35% 25%, rgba(255,255,255,0.6) 0%, rgba(56,189,248,0.2) 30%, rgba(3,7,18,0.5) 80%)',
            }}
          />

          {/* Center Holographic Synapse Brain Icon */}
          <svg
            viewBox="0 0 24 24"
            className="w-12 h-12 text-white relative z-10 drop-shadow-[0_0_12px_rgba(255,255,255,0.95)]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.04z" />
            <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.04z" />
          </svg>
        </div>

        {/* 6. Synaptic Telemetry Badge */}
        <div className="mt-2.5 bg-[#0a1024]/95 border border-cyan-400/50 px-3.5 py-1 rounded-full shadow-[0_4px_15px_rgba(6,182,212,0.4)] flex items-center gap-2 backdrop-blur-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="font-mono font-bold text-[11px] text-cyan-200 tracking-wider uppercase">
            NEURAL SYNAPSE • {power.toLocaleString()} TH/s
          </span>
        </div>
      </div>
    </div>
  );
};
