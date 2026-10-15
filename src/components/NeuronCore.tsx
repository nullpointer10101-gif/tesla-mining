import React from 'react';
import teslaOrbImg from '../assets/scene/tesla_orb_emblem.png';

export interface NeuronCoreProps {
  power: number;
  isActive?: boolean;
  onTap?: () => void;
  onMineTap?: (amount: number) => void;
  forceTier?: 'high' | 'low' | 'auto';
}

export const NeuronCore: React.FC<NeuronCoreProps> = ({ power }) => {
  return (
    <div className="relative w-full flex items-center justify-center select-none pointer-events-none">
      {/* 1. Ambient Tesla Red & Blue Cosmic Halo */}
      <div
        className="absolute w-[200px] h-[200px] sm:w-[250px] sm:h-[250px] rounded-full opacity-65 blur-[36px] pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(239, 68, 68, 0.75) 0%, rgba(220, 38, 38, 0.45) 40%, rgba(56, 189, 248, 0.25) 65%, transparent 85%)',
        }}
      />

      {/* 2. The Living TESLA Plasma Orb & Orbiting Coins */}
      <div className="relative w-[180px] h-[110px] sm:w-[240px] sm:h-[150px] md:w-[280px] md:h-[175px] max-h-[22vh] flex items-center justify-center pointer-events-none">
        <img
          src={teslaOrbImg}
          alt="Tesla Plasma Core"
          className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_0_30px_rgba(239,68,68,0.65)]"
        />

        {/* Crisp TH/s Badge */}
        <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 font-cyber font-bold text-amber-300 text-[10px] sm:text-[11px] tracking-wider drop-shadow-md whitespace-nowrap bg-[#120408]/90 px-2.5 py-0.5 rounded-full border border-red-500/50 pointer-events-none shadow-[0_0_12px_rgba(239,68,68,0.5)]">
          {power.toLocaleString()} TH/s
        </div>
      </div>
    </div>
  );
};
