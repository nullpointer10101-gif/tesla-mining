import React from 'react';

export const DiggoCharacterScene: React.FC = () => {
  return (
    <div className="relative w-full max-w-[340px] h-[210px] mx-auto flex items-center justify-center select-none overflow-hidden rounded-3xl">
      {/* Background Gradient simulating crystal mine cave */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1e2947] via-[#151c33] to-[#0c1020]" />

      {/* SVG Rich 3D Cartoon Mine Scene */}
      <svg
        viewBox="0 0 400 250"
        className="w-full h-full object-cover filter drop-shadow-lg"
      >
        <defs>
          {/* Gradients */}
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="60%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </linearGradient>

          <linearGradient id="rockGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>

          <linearGradient id="woodGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#78350f" />
            <stop offset="50%" stopColor="#92400e" />
            <stop offset="100%" stopColor="#451a03" />
          </linearGradient>

          <linearGradient id="crystalGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a5f3fc" />
            <stop offset="50%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>

          <linearGradient id="helmetGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="60%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#ca8a04" />
          </linearGradient>

          <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fdba74" />
            <stop offset="50%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>

          <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.8" />
            <stop offset="40%" stopColor="#f59e0b" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 1. Mine Cave Rocks & Entrance */}
        <path d="M0,0 L120,0 L160,70 L100,180 L0,250 Z" fill="url(#rockGrad)" opacity="0.9" />
        <path d="M400,0 L270,0 L240,80 L290,190 L400,250 Z" fill="url(#rockGrad)" opacity="0.9" />

        {/* Cave Entrance Arch */}
        <path d="M110,60 Q200,20 290,60 L290,250 L110,250 Z" fill="#0b0f19" />

        {/* Wooden Mine Support Beams */}
        <rect x="110" y="50" width="16" height="180" fill="url(#woodGrad)" rx="3" />
        <rect x="274" y="50" width="16" height="180" fill="url(#woodGrad)" rx="3" />
        <rect x="100" y="42" width="200" height="18" fill="url(#woodGrad)" rx="4" />

        {/* Hanging Lantern on Right */}
        <line x1="282" y1="60" x2="282" y2="85" stroke="#451a03" strokeWidth="3" />
        <circle cx="282" cy="100" r="28" fill="url(#lampGlow)" />
        <rect x="274" y="85" width="16" height="24" fill="#ca8a04" rx="3" />
        <circle cx="282" cy="97" r="5" fill="#fef08a" />

        {/* Hanging Lantern on Left */}
        <circle cx="118" cy="95" r="22" fill="url(#lampGlow)" />
        <rect x="112" y="82" width="12" height="18" fill="#ca8a04" rx="2" />

        {/* Glowing Blue Neural Crystals */}
        <polygon points="65,190 75,150 90,180 80,210" fill="url(#crystalGrad)" />
        <polygon points="85,200 95,165 105,195 95,215" fill="url(#crystalGrad)" opacity="0.8" />
        <polygon points="305,195 320,155 335,185 320,220" fill="url(#crystalGrad)" />
        <polygon points="325,205 340,170 350,200 335,225" fill="url(#crystalGrad)" opacity="0.9" />

        {/* Wooden Sign on Right: "GOOD NEURONS BRIGHTER TOMORROW" */}
        <rect x="295" y="115" width="85" height="55" fill="url(#woodGrad)" rx="4" stroke="#451a03" strokeWidth="2" />
        <text x="337" y="130" fill="#fef08a" fontSize="7.5" fontWeight="900" textAnchor="middle" fontFamily="sans-serif">
          GOOD NEURONS
        </text>
        <text x="337" y="142" fill="#fef08a" fontSize="7" fontWeight="800" textAnchor="middle" fontFamily="sans-serif">
          BRIGHTER
        </text>
        <text x="337" y="154" fill="#fef08a" fontSize="7" fontWeight="800" textAnchor="middle" fontFamily="sans-serif">
          TOMORROW 😊
        </text>

        {/* 2. THE CUTE MINER MASCOT */}
        <g transform="translate(130, 75)">
          {/* Miner Body (Plump round cute clay-like shape) */}
          <ellipse cx="65" cy="85" rx="38" ry="34" fill="url(#bodyGrad)" />

          {/* Wooden Pickaxe across back/hand */}
          <g transform="rotate(-30 40 50)">
            <rect x="35" y="10" width="10" height="95" fill="url(#woodGrad)" rx="4" />
            <path d="M10,22 Q40,12 70,22 L65,30 Q40,24 15,30 Z" fill="#94a3b8" stroke="#475569" strokeWidth="1.5" />
          </g>

          {/* Arms / Hands */}
          <circle cx="28" cy="80" r="13" fill="url(#bodyGrad)" />
          <circle cx="102" cy="80" r="13" fill="url(#bodyGrad)" />

          {/* Feet */}
          <ellipse cx="45" cy="118" rx="16" ry="10" fill="url(#bodyGrad)" />
          <ellipse cx="85" cy="118" rx="16" ry="10" fill="url(#bodyGrad)" />

          {/* Miner Head (Cute round chubby face) */}
          <ellipse cx="65" cy="52" rx="42" ry="38" fill="url(#bodyGrad)" />

          {/* Rosy Cheeks */}
          <ellipse cx="40" cy="58" rx="8" ry="5" fill="#f97316" opacity="0.4" />
          <ellipse cx="90" cy="58" rx="8" ry="5" fill="#f97316" opacity="0.4" />

          {/* Big Black Cute Eye (Left) */}
          <ellipse cx="50" cy="48" rx="6" ry="7" fill="#0f172a" />
          <circle cx="48" cy="45" r="2.5" fill="#ffffff" />

          {/* Winking Eye (Right) */}
          <path d="M80,48 Q88,40 96,48" fill="none" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />

          {/* Cute Open Mouth Smile */}
          <path d="M56,58 Q65,72 74,58 Z" fill="#991b1b" />
          <path d="M60,65 Q65,70 70,65 Z" fill="#f87171" />

          {/* Yellow Hard Hat with Headlamp */}
          <path d="M22,34 Q65,-2 108,34 Q65,24 22,34 Z" fill="url(#helmetGrad)" stroke="#b45309" strokeWidth="2" />
          {/* Helmet Brim */}
          <ellipse cx="65" cy="34" rx="48" ry="8" fill="url(#helmetGrad)" stroke="#b45309" strokeWidth="1.5" />

          {/* Headlamp */}
          <rect x="57" y="24" width="16" height="12" fill="#334155" rx="3" />
          <circle cx="65" cy="30" r="6" fill="#67e8f9" />
          <circle cx="65" cy="30" r="14" fill="url(#lampGlow)" opacity="0.8" />
        </g>
      </svg>
    </div>
  );
};
