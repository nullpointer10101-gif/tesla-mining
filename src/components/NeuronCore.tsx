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
      {/* 1. Ambient Tesla Red Cosmic Halo */}
      <div
        className="absolute w-[200px] h-[200px] sm:w-[250px] sm:h-[250px] rounded-full opacity-50 blur-[36px] pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(239, 68, 68, 0.6) 0%, rgba(220, 38, 38, 0.3) 45%, transparent 75%)',
        }}
      />

      {/* 2. Transparent Tesla Robot Miner (Replaces Orbital & Speed Meter) */}
      <div className="relative w-[190px] h-[170px] sm:w-[230px] sm:h-[200px] max-h-[24vh] flex items-center justify-center pointer-events-none">
        <img
          src={teslaRobotMinerImg}
          alt="Tesla Robot Miner"
          className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_0_20px_rgba(239,68,68,0.5)]"
        />
      </div>
    </div>
  );
};
