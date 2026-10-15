import React from 'react';
import teslaRobotMinerImg from '../assets/scene/tesla_robot_miner.png';

export interface NeuronCoreProps {
  power: number;
  isActive?: boolean;
  onTap?: () => void;
  onMineTap?: (amount: number) => void;
  forceTier?: 'high' | 'low' | 'auto';
}

export const NeuronCore: React.FC<NeuronCoreProps> = () => {
  return (
    <div className="relative w-full flex items-center justify-center select-none pointer-events-none">
      {/* 1. Ambient Tesla Crimson Nebula Flare behind Miner */}
      <div
        className="absolute w-[240px] h-[240px] sm:w-[300px] sm:h-[300px] rounded-full opacity-55 blur-[44px] pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(239, 68, 68, 0.65) 0%, rgba(185, 28, 28, 0.3) 45%, transparent 75%)',
        }}
      />

      {/* 2. Transparent Tesla Optimus Robot Miner Artwork */}
      <div className="relative w-[215px] sm:w-[265px] md:w-[290px] aspect-[1024/936] flex items-center justify-center pointer-events-none">
        <img
          src={teslaRobotMinerImg}
          alt="Tesla Optimus Robot Miner"
          className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_6px_28px_rgba(239,68,68,0.55)]"
        />
      </div>
    </div>
  );
};
