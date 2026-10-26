import React from 'react';
import { Gift } from 'lucide-react';
import { NeuronCore } from './NeuronCore';
import cosmicSpaceImg from '../assets/scene/tesla_cosmic_space.jpg';
import { useUiStore } from '../store/uiStore';
import { playFeedback } from '../services/sound';
import { triggerHaptic } from '../utils/telegram';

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

      {/* 2. Floating Holographic Crate Drop Widget on Scene */}
      <div className="absolute top-2 right-2 z-20">
        <button
          type="button"
          onClick={() => {
            playFeedback('success');
            triggerHaptic('medium');
            useUiStore.getState().setCrateModalOpen(true);
          }}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-[#180614]/90 border border-amber-500/50 shadow-[0_0_16px_rgba(245,158,11,0.4)] backdrop-blur-md active:scale-90 transition-all cursor-pointer group"
          title="Open Referral Mystery Crate (1k-5k Power)"
        >
          <div className="relative">
            <div className="w-6 h-6 xs:w-7 xs:h-7 rounded-xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center shadow-md animate-bounce-slow">
              <Gift className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          </div>
          <div className="flex flex-col text-left">
            <span className="text-[7.5px] xs:text-[8px] font-cyber font-black text-amber-300 uppercase leading-none">
              FREE CRATE
            </span>
            <span className="text-[9.5px] xs:text-[10px] font-cyber font-extrabold text-white leading-tight">
              1k-5k⚡
            </span>
          </div>
        </button>
      </div>

      {/* 3. Hero Robot Miner Artwork - Centered & Responsive */}
      <div className="relative z-10 w-full flex flex-col items-center justify-center shrink-0">
        <NeuronCore power={power} onMineTap={onMineTap} />
      </div>
    </div>
  );
};
