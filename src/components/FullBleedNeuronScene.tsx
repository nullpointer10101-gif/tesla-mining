import React, { useEffect, useRef } from 'react';

export const FullBleedNeuronScene: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = canvas.offsetWidth * window.devicePixelRatio || 400);
    let height = (canvas.height = canvas.offsetHeight * window.devicePixelRatio || 650);

    // Floating Synaptic Spores/Particles
    const particleCount = 35;
    const particles = Array.from({ length: particleCount }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.4 * window.devicePixelRatio,
      vy: -(Math.random() * 0.8 + 0.3) * window.devicePixelRatio,
      radius: (Math.random() * 2.5 + 1) * window.devicePixelRatio,
      color: Math.random() > 0.4 ? '#38bdf8' : Math.random() > 0.5 ? '#facc15' : '#c084fc',
      alpha: Math.random() * 0.6 + 0.3,
      pulse: Math.random() * Math.PI * 2,
    }));

    // Random electrical lightning discharges across crystal nodes
    let lightningTimer = 0;
    interface LightningArc {
      points: { x: number; y: number }[];
      alpha: number;
    }
    let currentArc: LightningArc | null = null;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Draw floating ambient neural dust/particles
      for (let p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.pulse += 0.04;

        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }

        const currentAlpha = p.alpha * (0.6 + 0.4 * Math.sin(p.pulse));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = currentAlpha;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8 * window.devicePixelRatio;
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;
      ctx.shadowBlur = 0;

      // 2. Random lightning arc around the central neural crystal
      lightningTimer++;
      if (lightningTimer > 75 && Math.random() < 0.1) {
        lightningTimer = 0;
        const centerX = width * 0.5;
        const centerY = height * 0.48;
        const pts = [{ x: centerX, y: centerY }];
        let currX = centerX;
        let currY = centerY;
        const segments = 5;
        for (let s = 0; s < segments; s++) {
          currX += (Math.random() - 0.5) * 60 * window.devicePixelRatio;
          currY += (Math.random() - 0.5) * 60 * window.devicePixelRatio;
          pts.push({ x: currX, y: currY });
        }
        currentArc = { points: pts, alpha: 1.0 };
      }

      if (currentArc) {
        ctx.beginPath();
        ctx.moveTo(currentArc.points[0].x, currentArc.points[0].y);
        for (let pt of currentArc.points) {
          ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = `rgba(56, 189, 248, ${currentArc.alpha})`;
        ctx.lineWidth = 2 * window.devicePixelRatio;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12 * window.devicePixelRatio;
        ctx.stroke();
        ctx.shadowBlur = 0;

        currentArc.alpha -= 0.1;
        if (currentArc.alpha <= 0) currentArc = null;
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
      {/* 1. Deep Atmospheric Gradient Layer (Translucent to blend with Global Background) */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0c142b]/70 to-[#050814]/90" />

      {/* 2. Soft Celestial Volumetric God Rays */}
      <div
        className="absolute -top-10 left-1/2 -translate-x-1/2 w-[420px] h-[340px] opacity-40 blur-3xl pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, rgba(56, 189, 248, 0.4) 0%, rgba(129, 140, 248, 0.2) 40%, transparent 70%)',
        }}
      />

      {/* 3. Layered Illustrated Cavern Vector Art (Full-Bleed, Rich Game Quality) */}
      <svg
        viewBox="0 0 400 680"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full object-cover filter drop-shadow-xl opacity-90"
      >
        <defs>
          <linearGradient id="caveRock" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2c395e" />
            <stop offset="50%" stopColor="#1a233d" />
            <stop offset="100%" stopColor="#0c1122" />
          </linearGradient>

          <linearGradient id="mineWood" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#854d0e" />
            <stop offset="50%" stopColor="#a16207" />
            <stop offset="100%" stopColor="#583101" />
          </linearGradient>

          <linearGradient id="cyanGem" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="30%" stopColor="#38bdf8" />
            <stop offset="70%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#075985" />
          </linearGradient>

          <linearGradient id="purpleGem" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5d0fe" />
            <stop offset="40%" stopColor="#c084fc" />
            <stop offset="80%" stopColor="#7e22ce" />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>

          <linearGradient id="goldGem" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#ca8a04" />
          </linearGradient>

          <radialGradient id="lanternGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="coreAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.75" />
            <stop offset="40%" stopColor="#818cf8" stopOpacity="0.35" />
            <stop offset="85%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* --- Upper Cavern Ceiling & Rock Arches --- */}
        <path d="M0,0 L160,0 Q120,60 70,80 L0,110 Z" fill="url(#caveRock)" />
        <path d="M400,0 L240,0 Q280,60 330,80 L400,110 Z" fill="url(#caveRock)" />

        {/* Wooden Mine Frame Architecture (Foreground Arches framing the center) */}
        {/* Left Vertical Post */}
        <rect x="24" y="90" width="16" height="380" fill="url(#mineWood)" rx="3" opacity="0.9" />
        {/* Right Vertical Post */}
        <rect x="360" y="90" width="16" height="380" fill="url(#mineWood)" rx="3" opacity="0.9" />
        {/* Horizontal Overhead Beam */}
        <rect x="14" y="80" width="372" height="18" fill="url(#mineWood)" rx="4" opacity="0.95" />

        {/* Diagonal Cross Supports */}
        <polygon points="40,98 90,98 40,148" fill="#583101" opacity="0.8" />
        <polygon points="360,98 310,98 360,148" fill="#583101" opacity="0.8" />

        {/* --- Hanging Warm Mine Lanterns with Glowing Light --- */}
        {/* Left Lantern */}
        <line x1="75" y1="98" x2="75" y2="125" stroke="#451a03" strokeWidth="2.5" />
        <circle cx="75" cy="140" r="38" fill="url(#lanternGlow)" />
        <rect x="67" y="125" width="16" height="24" fill="#ca8a04" rx="3" />
        <circle cx="75" cy="137" r="5" fill="#fef08a" />

        {/* Right Lantern */}
        <line x1="325" y1="98" x2="325" y2="125" stroke="#451a03" strokeWidth="2.5" />
        <circle cx="325" cy="140" r="38" fill="url(#lanternGlow)" />
        <rect x="317" y="125" width="16" height="24" fill="#ca8a04" rx="3" />
        <circle cx="325" cy="137" r="5" fill="#fef08a" />

        {/* --- Glowing Cybernetic Neural Crystals on Rocks (Left Side) --- */}
        <polygon points="12,410 32,320 54,370 38,440" fill="url(#cyanGem)" />
        <polygon points="34,430 52,350 72,400 54,450" fill="url(#cyanGem)" opacity="0.9" />
        <polygon points="5,435 24,375 42,425 22,465" fill="url(#purpleGem)" opacity="0.8" />

        {/* --- Glowing Neural Crystals on Rocks (Right Side) --- */}
        <polygon points="388,410 368,320 346,370 362,440" fill="url(#cyanGem)" />
        <polygon points="366,430 348,350 328,400 346,450" fill="url(#cyanGem)" opacity="0.9" />
        <polygon points="395,435 376,375 358,425 378,465" fill="url(#goldGem)" opacity="0.8" />

        {/* --- Wooden Mining Signpost on Right --- */}
        <g transform="translate(305, 230)">
          <rect x="18" y="45" width="8" height="50" fill="url(#mineWood)" rx="2" />
          <rect x="0" y="0" width="82" height="50" fill="url(#mineWood)" rx="6" stroke="#451a03" strokeWidth="2" />
          <text x="41" y="16" fill="#fef08a" fontSize="7.5" fontWeight="900" textAnchor="middle" fontFamily="sans-serif">
            GOOD NEURONS
          </text>
          <text x="41" y="27" fill="#fef08a" fontSize="7" fontWeight="800" textAnchor="middle" fontFamily="sans-serif">
            BRIGHTER
          </text>
          <text x="41" y="38" fill="#fef08a" fontSize="7" fontWeight="800" textAnchor="middle" fontFamily="sans-serif">
            TOMORROW 😊
          </text>
        </g>

        {/* --- THE GRAND 3D CYBER-NEURAL BRAIN & CRYSTAL CORE --- */}
        <g transform="translate(200, 310)">
          {/* Ambient Core Light Aura */}
          <circle cx="0" cy="0" r="105" fill="url(#coreAura)" />

          {/* Holographic Synaptic Connecting Rings */}
          <circle cx="0" cy="0" r="76" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="6,4" opacity="0.7" />
          <circle cx="0" cy="0" r="62" fill="none" stroke="#c084fc" strokeWidth="1.2" strokeDasharray="3,3" opacity="0.6" />

          {/* Satellite Crystal Node Satellites on Orbit */}
          <polygon points="0,-76 -6,-68 0,-60 6,-68" fill="#facc15" filter="drop-shadow(0 0 5px #facc15)" />
          <polygon points="0,76 -6,84 0,92 6,84" fill="#38bdf8" filter="drop-shadow(0 0 5px #38bdf8)" />
          <polygon points="-76,0 -84,-6 -92,0 -84,6" fill="#c084fc" filter="drop-shadow(0 0 5px #c084fc)" />
          <polygon points="76,0 84,-6 92,0 84,6" fill="#34d399" filter="drop-shadow(0 0 5px #34d399)" />

          {/* Central 3D High-Gloss Neural Cortex Sphere */}
          <circle cx="0" cy="0" r="50" fill="url(#cyanGem)" stroke="#e0f2fe" strokeWidth="3" filter="drop-shadow(0 0 20px #0284c7)" />

          {/* Bio-Digital Cortex Folds & Axon Conduits */}
          {/* Left Hemisphere Glyphs */}
          <path
            d="M-5,-34 Q-28,-28 -34,-10 Q-40,8 -32,26 Q-22,42 -5,42 Q-14,24 -14,5 Q-14,-15 -5,-34 Z"
            fill="#0369a1"
            opacity="0.75"
          />
          <path
            d="M-5,-30 Q-24,-24 -28,-8 Q-32,6 -26,20 Q-18,34 -5,36"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M-22,-2 Q-12,2 -5,0 M-20,16 Q-12,18 -5,14"
            fill="none"
            stroke="#bae6fd"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Right Hemisphere Glyphs */}
          <path
            d="M5,-34 Q28,-28 34,-10 Q40,8 32,26 Q22,42 5,42 Q14,24 14,5 Q14,-15 5,-34 Z"
            fill="#0369a1"
            opacity="0.75"
          />
          <path
            d="M5,-30 Q24,-24 28,-8 Q32,6 26,20 Q18,34 5,36"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M22,-2 Q12,2 5,0 M20,16 Q12,18 5,14"
            fill="none"
            stroke="#bae6fd"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Central Golden Synapse Pulse Bridge */}
          <line x1="0" y1="-32" x2="0" y2="34" stroke="#fef08a" strokeWidth="2.5" strokeDasharray="4,2" />
          <circle cx="0" cy="0" r="7" fill="#facc15" stroke="#fef9c3" strokeWidth="1.5" filter="drop-shadow(0 0 10px #facc15)" />

          {/* Neural Crystal Facet Highlights */}
          <polygon points="-8,-25 0,-42 8,-25 0,-15" fill="#ffffff" opacity="0.6" />
        </g>

        {/* --- Cyber Cavern Floor Rocks & Foundation --- */}
        <path d="M0,520 Q100,500 200,515 Q300,500 400,520 L400,680 L0,680 Z" fill="url(#caveRock)" opacity="0.95" />
      </svg>

      {/* 4. Canvas for dynamic particle sparks and electric discharges */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
    </div>
  );
};
