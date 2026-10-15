import React from 'react';
import { NeuronCore } from './NeuronCore';
import cosmicSpaceImg from '../assets/scene/tesla_cosmic_space.jpg';

interface SceneProps {
  power: number;
  tokens: number;
  liveTokens: number;
  isActive: boolean;
  onMineTap?: (amount: number) => void;
}

export const Scene: React.FC<SceneProps> = ({
  power,
  onMineTap,
}) => {
  return (
    <div className="relative flex-1 min-h-0 w-full flex flex-col items-center justify-center overflow-hidden select-none px-2 py-2">
      {/* 1. Layered Tesla Cosmic Red Artwork Background */}
      <div
        className="absolute pointer-events-none select-none z-0 inset-0 w-full h-full"
        style={{
          background: 'radial-gradient(ellipse at 50% 20%, #300710 0%, #140308 50%, #060207 100%)',
        }}
      >
        {/* Tesla Cosmic Red Nebula Backdrop */}
        <img
          src={cosmicSpaceImg}
          alt="Tesla Cosmic Atmosphere"
          className="w-full h-full object-cover opacity-30 mix-blend-screen pointer-events-none"
        />

        {/* Radial Red Core Glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 45%, rgba(239, 68, 68, 0.25) 0%, transparent 65%)',
          }}
        />
      </div>

      {/* 2. Hero Robot Miner Artwork - Centered & Responsive */}
      <div className="relative z-10 w-full flex flex-col items-center justify-center shrink-0">
        <NeuronCore power={power} onMineTap={onMineTap} />
      </div>
    </div>
  );
};
