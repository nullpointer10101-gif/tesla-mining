import React from 'react';
import teslaRobotMinerWebp from '../assets/scene/tesla_robot_miner.webp';
import teslaRobotMinerImg from '../assets/scene/tesla_robot_miner.png';
import { playFeedback } from '../services/sound';

export interface NeuronCoreProps {
  power?: number;
  isActive?: boolean;
  onTap?: () => void;
  onMineTap?: (amount: number) => void;
  forceTier?: 'high' | 'low' | 'auto';
}

export const NeuronCore: React.FC<NeuronCoreProps> = ({ onMineTap }) => {
  const handleTap = () => {
    playFeedback('coin');
    if (onMineTap) {
      onMineTap(0.00002);
    }
  };

  return (
    <div
      onClick={handleTap}
      className="relative w-full flex items-center justify-center select-none"
    >
      {/* 1. Ambient Tesla Red Cosmic Halo behind Robot Miner */}
      <div
        className="absolute w-[220px] h-[220px] xs:w-[260px] xs:h-[260px] sm:w-[320px] sm:h-[320px] rounded-full opacity-65 blur-[35px] xs:blur-[45px] pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(239, 68, 68, 0.75) 0%, rgba(185, 28, 28, 0.35) 45%, transparent 75%)',
        }}
      />

      {/* 2. Hero-sized Responsive Tesla Optimus Robot Miner Graphic */}
      <div className="relative w-full max-w-[240px] xs:max-w-[280px] sm:max-w-[340px] aspect-[1024/936] max-h-[26vh] xs:max-h-[30vh] sm:max-h-[38vh] flex items-center justify-center cursor-pointer active:scale-95 transition-transform duration-150">
        <picture className="w-full h-full flex items-center justify-center">
          <source type="image/webp" srcSet={teslaRobotMinerWebp} />
          <img
            src={teslaRobotMinerWebp || teslaRobotMinerImg}
            alt="Tesla Robot Miner"
            width={1024}
            height={936}
            loading="eager"
            decoding="async"
            className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_8px_32px_rgba(239,68,68,0.6)]"
          />
        </picture>
      </div>
    </div>
  );
};
