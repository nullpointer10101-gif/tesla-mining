import React from 'react';
import teslaRobotMinerImg from '../assets/scene/tesla_robot_miner.png';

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
      {/* 1. Ambient Tesla Red & Crimson Glow behind Robot Miner */}
      <div
        className="absolute w-[220px] h-[220px] sm:w-[260px] sm:h-[260px] rounded-full opacity-60 blur-[36px] pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(239, 68, 68, 0.7) 0%, rgba(185, 28, 28, 0.4) 45%, rgba(56, 189, 248, 0.15) 70%, transparent 85%)',
        }}
      />

      {/* 2. Transparent Tesla Robot Miner Artwork */}
      <div className="relative w-[190px] h-[175px] sm:w-[230px] sm:h-[210px] md:w-[260px] md:h-[235px] max-h-[26vh] flex items-center justify-center pointer-events-none">
        <img
          src={teslaRobotMinerImg}
          alt="Tesla Optimus Robot Miner"
          className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_0_25px_rgba(239,68,68,0.6)]"
        />

        {/* Crisp TH/s Badge */}
        <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 font-cyber font-bold text-amber-300 text-[10px] sm:text-[11px] tracking-wider drop-shadow-md whitespace-nowrap bg-[#120408]/90 px-3 py-0.5 rounded-full border border-red-500/60 pointer-events-none shadow-[0_0_12px_rgba(239,68,68,0.5)]">
          {power.toLocaleString()} TH/s
        </div>
      </div>
    </div>
  );
};
