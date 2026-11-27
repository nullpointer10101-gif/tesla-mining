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
      {/* 1. Ambient Tesla Red Cosmic Halo behind Robot Miner (radial gradient, no blur filter) */}
      <div
        className="absolute w-[240px] h-[240px] xs:w-[280px] xs:h-[280px] sm:w-[340px] sm:h-[340px] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(239, 68, 68, 0.5) 0%, rgba(185, 28, 28, 0.2) 45%, transparent 72%)',
        }}
      />

      {/* 2. Hero-sized Responsive Tesla Optimus Robot Miner Graphic */}
      <div className="relative w-full max-w-[210px] xs:max-w-[250px] sm:max-w-[320px] aspect-[1024/936] max-h-[24vh] xs:max-h-[28vh] sm:max-h-[36vh] flex items-center justify-center cursor-pointer active:scale-95 transition-transform duration-150">
        <picture className="w-full h-full flex items-center justify-center">
          <source type="image/webp" srcSet={teslaRobotMinerWebp} />
          <img
            src={teslaRobotMinerWebp || teslaRobotMinerImg}
            alt="Tesla Robot Miner"
            width={1024}
            height={936}
            loading="eager"
            decoding="async"
            className="w-full h-full object-contain pointer-events-none select-none"
          />
        </picture>
      </div>
    </div>
  );
};
