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
      {/* 1. Ambient Tesla Red Cosmic Halo behind Robot Miner */}
      <div
        className="absolute w-[240px] h-[240px] sm:w-[280px] sm:h-[280px] rounded-full opacity-60 blur-[40px] pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(239, 68, 68, 0.7) 0%, rgba(185, 28, 28, 0.35) 45%, transparent 75%)',
        }}
      />

      {/* 2. Hero-sized Transparent Tesla Optimus Robot Miner Graphic */}
      <div className="relative w-[250px] sm:w-[290px] aspect-[1024/936] max-h-[30vh] flex items-center justify-center pointer-events-none">
        <img
          src={teslaRobotMinerImg}
          alt="Tesla Robot Miner"
          className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_6px_28px_rgba(239,68,68,0.55)]"
        />
      </div>
    </div>
  );
};
