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
      {/* 1. Layered Tesla Cosmic Red Artwork Backgrounds */}
      <div
        className="absolute pointer-events-none select-none z-0 inset-0 w-full h-full"
        style={{
          background: 'radial-gradient(ellipse at 50% 15%, #2a050e 0%, #120307 55%, #050106 100%)',
        }}
      >
        {/* Tesla Cosmic Red Nebula Backdrop (full coverage, seamless) */}
        <img
          src={cosmicSpaceImg}
          alt="Tesla Cosmic Atmosphere"
          className="w-full h-full object-cover opacity-70 mix-blend-screen pointer-events-none"
        />

        {/* Ambient Red Core Glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 30%, rgba(239, 68, 68, 0.22) 0%, transparent 68%)',
          }}
        />
      </div>

      {/* 2. Central Non-Clickable Tesla Robot Artwork */}
      <div className="relative z-10 w-full flex flex-col items-center justify-center shrink-0 pointer-events-none select-none my-auto">
        <NeuronCore power={power} />
      </div>

      {/* 3. Dynamic Cybernetic Token Accumulator Plate */}
      <div className="relative z-10 flex flex-col items-center text-center pb-2.5 shrink-0">
        <p className="text-[10px] sm:text-[11px] font-cyber font-bold text-red-400/90 uppercase tracking-[0.25em] drop-shadow-[0_0_10px_rgba(239,68,68,0.7)] mb-1">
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
