import React, { useEffect, useRef } from 'react';
import { Brain, Zap, Sparkles } from 'lucide-react';

interface FloatingNeuronCoreProps {
  hashrateTh: string;
}

export const FloatingNeuronCore: React.FC<FloatingNeuronCoreProps> = ({ hashrateTh }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = canvas.offsetWidth * window.devicePixelRatio || 320);
    let height = (canvas.height = canvas.offsetHeight * window.devicePixelRatio || 260);

    // Synaptic Sparks
    const sparks = Array.from({ length: 18 }).map(() => ({
      angle: Math.random() * Math.PI * 2,
      dist: Math.random() * 80 + 30,
      speed: (Math.random() * 0.02 + 0.01) * (Math.random() > 0.5 ? 1 : -1),
      radius: Math.random() * 2 + 1,
      color: Math.random() > 0.5 ? '#38bdf8' : '#facc15',
    }));

    let tick = 0;

    const render = () => {
      tick++;
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;

      // Orbiting Spark Particles
      for (let s of sparks) {
        s.angle += s.speed;
        const px = cx + Math.cos(s.angle) * (s.dist * window.devicePixelRatio);
        const py = cy + Math.sin(s.angle) * (s.dist * 0.7 * window.devicePixelRatio);

        ctx.beginPath();
        ctx.arc(px, py, s.radius * window.devicePixelRatio, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 8 * window.devicePixelRatio;
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      animId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div className="relative w-full h-[220px] sm:h-[250px] flex items-center justify-center select-none pointer-events-none">
      {/* Background Spark Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Ambient Neural Core Glow Halo */}
      <div className="absolute w-48 h-48 rounded-full bg-cyan-500/20 blur-3xl animate-pulse" />
      <div className="absolute w-36 h-36 rounded-full bg-purple-500/25 blur-2xl animate-pulse" style={{ animationDelay: '1s' }} />

      {/* Floating 3D Cyber-Neuron Rig */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        {/* Outer Rotating Quantum Ring 1 */}
        <div
          className="w-44 h-44 sm:w-48 sm:h-48 rounded-full border-2 border-dashed border-cyan-400/40 flex items-center justify-center relative animate-spin-slow"
          style={{ animationDuration: '24s' }}
        >
          {/* Orbital Satellite Energy Crystals */}
          <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#facc15] shadow-[0_0_12px_#facc15]" />
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#38bdf8] shadow-[0_0_12px_#38bdf8]" />
          <div className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#c084fc] shadow-[0_0_10px_#c084fc]" />
          <div className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#34d399] shadow-[0_0_10px_#34d399]" />
        </div>

        {/* Counter-Rotating Ring 2 */}
        <div
          className="absolute w-36 h-36 sm:w-40 sm:h-40 rounded-full border border-dotted border-purple-400/50 flex items-center justify-center animate-spin-reverse"
          style={{ animationDuration: '16s' }}
        />

        {/* Central Glowing 3D Glassmorphic Neural Sphere */}
        <div className="absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-[#0284c7] via-[#0f172a] to-[#7c3aed] border-2 border-cyan-300/80 shadow-[0_0_35px_rgba(56,189,248,0.7),inset_0_0_20px_rgba(255,255,255,0.4)] flex items-center justify-center backdrop-blur-md">
          {/* 3D Brain Icon with Synaptic Glow */}
          <div className="relative">
            <Brain className="w-12 h-12 sm:w-14 sm:h-14 text-cyan-200 filter drop-shadow-[0_0_10px_#38bdf8] animate-pulse" />
            <Sparkles className="w-4 h-4 text-[#facc15] absolute -top-1 -right-1 animate-spin" style={{ animationDuration: '6s' }} />
          </div>
        </div>

        {/* Floating Telemetry Badge */}
        <div className="absolute -bottom-3 px-3.5 py-1 rounded-full bg-[#0b1224]/90 border border-[#263765] shadow-[0_4px_16px_rgba(0,0,0,0.8)] backdrop-blur-md flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-[10px] font-mono font-bold text-cyan-300 tracking-wider uppercase">
            SYNAPSE MATRIX • {hashrateTh} TH/s
          </span>
        </div>
      </div>
    </div>
  );
};
