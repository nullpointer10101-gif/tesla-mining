import React from 'react';

interface Neuron2DFallbackProps {
  power: number;
  onTap: (e: React.MouseEvent | React.TouchEvent) => void;
  isTapping: boolean;
}

export const Neuron2DFallback: React.FC<Neuron2DFallbackProps> = ({
  power,
  onTap,
  isTapping,
}) => {
  return (
    <div
      onClick={onTap}
      onTouchStart={onTap}
      className={`relative w-[280px] h-[260px] flex items-center justify-center cursor-pointer select-none transition-transform duration-100 ${
        isTapping ? 'scale-90' : 'hover:scale-105 active:scale-95'
      }`}
    >
      <svg
        viewBox="0 0 300 300"
        className="w-full h-full overflow-visible pointer-events-none"
      >
        <defs>
          {/* Bioluminescent Soma Gradient */}
          <radialGradient id="somaGrad2D" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.9" />
            <stop offset="60%" stop-color="#6366f1" stop-opacity="0.85" />
            <stop offset="85%" stop-color="#38bdf8" stop-opacity="0.95" />
            <stop offset="100%" stop-color="#00f0ff" stop-opacity="1" />
          </radialGradient>

          {/* Nucleus Warm Gold Gradient */}
          <radialGradient id="nucleusGrad2D" cx="40%" cy="40%" r="60%">
            <stop offset="0%" stop-color="#fef08a" />
            <stop offset="40%" stop-color="#f59e0b" />
            <stop offset="100%" stop-color="#d97706" />
          </radialGradient>

          {/* Glowing Filters */}
          <filter id="glowCyan" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* 1. Branching Dendrites */}
        <g stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" opacity="0.85">
          {/* Branch 1 */}
          <path d="M150,150 Q110,90 70,60 Q50,45 35,50" fill="none" />
          <path d="M70,60 Q80,35 90,20" fill="none" strokeWidth="1.8" />
          {/* Branch 2 */}
          <path d="M150,150 Q190,90 230,60 Q250,45 265,50" fill="none" />
          <path d="M230,60 Q220,35 210,20" fill="none" strokeWidth="1.8" />
          {/* Branch 3 */}
          <path d="M150,150 Q90,150 45,150 Q25,150 15,165" fill="none" />
          {/* Branch 4 */}
          <path d="M150,150 Q210,150 255,150 Q275,150 285,135" fill="none" />
          {/* Branch 5 */}
          <path d="M150,150 Q110,210 70,240 Q50,255 35,250" fill="none" />
          <path d="M70,240 Q80,265 90,280" fill="none" strokeWidth="1.8" />
          {/* Branch 6 */}
          <path d="M150,150 Q190,210 230,240 Q250,255 265,250" fill="none" />
          <path d="M230,240 Q220,265 210,280" fill="none" strokeWidth="1.8" />
        </g>

        {/* 2. Synapse Nodes at Tips */}
        <g fill="#38bdf8" filter="url(#glowCyan)">
          <circle cx="35" cy="50" r="4" />
          <circle cx="90" cy="20" r="3.5" fill="#facc15" />
          <circle cx="265" cy="50" r="4" />
          <circle cx="210" cy="20" r="3.5" fill="#facc15" />
          <circle cx="15" cy="165" r="4" />
          <circle cx="285" cy="135" r="4" />
          <circle cx="35" cy="250" r="4" />
          <circle cx="90" cy="280" r="3.5" fill="#34d399" />
          <circle cx="265" cy="250" r="4" />
          <circle cx="210" cy="280" r="3.5" fill="#34d399" />
        </g>

        {/* 3. Orbiting Rings */}
        <ellipse
          cx="150"
          cy="150"
          rx="110"
          ry="48"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.5"
          opacity="0.5"
          transform="rotate(-25 150 150)"
        />
        <ellipse
          cx="150"
          cy="150"
          rx="110"
          ry="48"
          fill="none"
          stroke="#c084fc"
          strokeWidth="1.5"
          opacity="0.5"
          transform="rotate(35 150 150)"
        />

        {/* Orbiting Satellites */}
        <circle cx="240" cy="120" r="4.5" fill="#facc15" filter="url(#glowCyan)" />
        <circle cx="65" cy="180" r="4.5" fill="#38bdf8" filter="url(#glowCyan)" />

        {/* 4. Bioluminescent Soma Body */}
        <circle
          cx="150"
          cy="150"
          r="54"
          fill="url(#somaGrad2D)"
          stroke="#00f0ff"
          strokeWidth="2.5"
          filter="url(#glowCyan)"
        />

        {/* 5. Emissive Nucleus */}
        <circle
          cx="150"
          cy="148"
          r="22"
          fill="url(#nucleusGrad2D)"
          filter="drop-shadow(0 0 10px #f59e0b)"
          className="animate-pulse"
        />

        {/* Nucleus Lightning Glyph */}
        <text
          x="150"
          y="155"
          textAnchor="middle"
          fontSize="22"
          fill="#ffffff"
          className="font-black select-none pointer-events-none"
        >
          ⚡
        </text>
      </svg>

      {/* Crisp Center-Lower TH/s Label */}
      <div className="absolute bottom-[36px] left-1/2 -translate-x-1/2 font-mono font-black text-[#34d399] text-[12px] tracking-wider drop-shadow-md whitespace-nowrap bg-[#040816]/80 px-2.5 py-0.5 rounded-full border border-emerald-500/30 pointer-events-none">
        {power.toLocaleString()} TH/s
      </div>

      {/* Low-End Fallback Badge */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[9px] font-game text-cyan-400/90 uppercase tracking-widest bg-[#060a18]/80 px-2.5 py-0.5 rounded-full border border-cyan-500/30 pointer-events-none shadow-sm">
        NEURON CORE • ECO MODE
      </div>
    </div>
  );
};
