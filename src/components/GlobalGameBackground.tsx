import React from 'react';

export const GlobalGameBackground: React.FC = () => {
  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0 bg-[#060207]">
      {/* 1. Real Static High-Definition Tesla Space Artwork */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat filter brightness-[0.7] contrast-110 scale-105 transition-all duration-700"
        style={{
          backgroundImage: `url('/src/assets/scene/tesla_core_scene.jpg')`,
        }}
      />

      {/* 2. Top-to-Bottom Cyber Atmospheric Gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#18040a]/60 via-[#0a030c]/70 to-[#060207]/90" />

      {/* 3. Top Red Flare Ambient Lighting */}
      <div
        className="absolute -top-16 left-1/2 -translate-x-1/2 w-[360px] h-[220px] opacity-45 blur-[65px] pointer-events-none"
        style={{
          background: 'radial-gradient(circle, #ef4444 0%, #b91c1c 50%, transparent 80%)',
        }}
      />

      {/* 4. Mid-Screen Tesla Orb Glow Halo */}
      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[300px] h-[300px] opacity-40 blur-[75px] pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(239,68,68,0.7) 0%, rgba(56,189,248,0.3) 50%, transparent 75%)',
        }}
      />

      {/* 5. Subtle Cyber Grid Texture */}
      <div
        className="absolute inset-0 opacity-[0.05] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(#ef4444 1.5px, transparent 1.5px)`,
          backgroundSize: '24px 24px',
        }}
      />
    </div>
  );
};

