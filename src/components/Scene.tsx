import React from 'react';
import { NeuronCore } from './NeuronCore';
import tokenPlateImg from '../assets/scene/tesla_token_plate_clean.png';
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
  liveTokens,
}) => {
  const usdEquiv = liveTokens * 0.0001;

  return (
    <div className="relative flex-1 min-h-0 w-full flex flex-col items-center justify-between overflow-hidden select-none px-2">
      {/* 1. Layered Tesla Cosmic Red Artwork Backgrounds (Reverted to Exact Original) */}
      <div
        className="absolute pointer-events-none select-none z-0 inset-0 w-full h-full"
        style={{
          background: 'radial-gradient(ellipse at 50% 10%, #300710 0%, #140308 50%, #060207 100%)',
        }}
      >
        {/* Tesla Cosmic Red Nebula Backdrop (no duplicate plates) */}
        <img
          src={cosmicSpaceImg}
          alt="Tesla Cosmic Atmosphere"
          className="w-full h-[65%] object-cover opacity-35 mix-blend-screen pointer-events-none"
        />

        {/* Radial Red Core Glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 28%, rgba(239, 68, 68, 0.25) 0%, transparent 65%)',
          }}
        />
      </div>

      {/* 2. Central Robot Miner Artwork */}
      <div className="relative z-10 w-full flex flex-col items-center justify-center shrink-0 pointer-events-none select-none mt-0.5">
        <NeuronCore power={power} />
      </div>

      {/* 3. Dynamic Cybernetic Token Accumulator Plate (Exact 386129b position) */}
      <div className="relative z-10 flex flex-col items-center text-center my-auto shrink-0">
        <p className="text-[9px] sm:text-[11px] font-cyber font-bold text-red-300/90 uppercase tracking-[0.2em] drop-shadow-sm mb-0.5">
          MINED TESLA ACCUMULATOR
        </p>

        {/* Exact Cybernetic Badge Frame from 2nd Photo */}
        <div className="relative w-[210px] sm:w-[275px] aspect-[404/175] flex items-center justify-center filter drop-shadow-[0_4px_18px_rgba(239,68,68,0.5)]">
          <img
            src={tokenPlateImg}
            alt="Tesla Cyber Plate"
            className="w-full h-full object-contain pointer-events-none select-none"
          />

          {/* Dynamic Live Tokens and USD Overlay Inside Black Screen Area */}
          <div
            className="absolute flex flex-col items-center justify-center pointer-events-none select-none"
            style={{
              top: '20%',
              bottom: '22%',
              left: '25%',
              right: '15%',
            }}
          >
            {/* Dynamic Real-time Token Counter */}
            <span className="font-cyber font-extrabold text-white text-[14px] sm:text-[17px] tracking-tight tabular-nums drop-shadow-[0_0_10px_rgba(255,255,255,0.9)] leading-tight">
              {liveTokens.toFixed(5)}
            </span>

            {/* Currency Label and USD Value */}
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="font-cyber font-black text-[10px] sm:text-[11px] text-red-400 uppercase tracking-wider drop-shadow-[0_0_8px_rgba(239,68,68,0.9)]">
                TESLA
              </span>
              <span className="text-[9px] sm:text-[10px] font-cyber font-semibold text-slate-300/90 tracking-tight">
                ≈ ${usdEquiv.toFixed(4)} USD
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
