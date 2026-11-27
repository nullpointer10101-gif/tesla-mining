import React from 'react';

export const GlobalGameBackground: React.FC = () => {
  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0 bg-[#060207]">
      {/* 1. Real Static High-Definition Tesla Space Artwork */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat brightness-[0.7] contrast-110"
        style={{
          backgroundImage: `url('/src/assets/scene/tesla_core_scene.jpg')`,
        }}
      />

      {/* 2. Top-to-Bottom Cyber Atmospheric Gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#18040a]/60 via-[#0a030c]/75 to-[#060207]/95" />

      {/* 3. Ambient Radial Red Glows (zero CSS blur filter cost) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 35% at 50% 0%, rgba(239, 68, 68, 0.28) 0%, transparent 70%), radial-gradient(circle 45% at 50% 42%, rgba(239, 68, 68, 0.2) 0%, rgba(56, 189, 248, 0.08) 45%, transparent 75%)',
        }}
      />

      {/* 4. Subtle Cyber Grid Texture */}
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(#ef4444 1.5px, transparent 1.5px)`,
          backgroundSize: '24px 24px',
        }}
      />
    </div>
  );
};
