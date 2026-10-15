import React from 'react';
import { Power, Sparkles } from 'lucide-react';

interface TimerButtonProps {
  isMining: boolean;
  timeLeftSeconds: number;
  formatCountdown: (seconds: number) => string;
  onClick: () => void;
}

export const TimerButton: React.FC<TimerButtonProps> = ({
  isMining,
  timeLeftSeconds,
  formatCountdown,
  onClick,
}) => {
  const isReadyToClaim = !isMining || timeLeftSeconds <= 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full py-3.5 font-game text-white text-base sm:text-lg tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer btn-3d-timer select-none ${
        isReadyToClaim ? 'animate-pulse' : ''
      }`}
      style={{ borderRadius: '16px' }}
    >
      {isMining && timeLeftSeconds > 0 ? (
        <span className="font-game text-xl tracking-widest text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] tabular-nums">
          {formatCountdown(timeLeftSeconds)}
        </span>
      ) : (
        <>
          <Sparkles className="w-5 h-5 text-white animate-spin-slow" />
          <span className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
            CLAIM
          </span>
        </>
      )}
    </button>
  );
};
