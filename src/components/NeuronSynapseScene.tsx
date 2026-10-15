import React, { useEffect, useRef } from 'react';
import { Sparkles, Zap, Activity } from 'lucide-react';

export const NeuronSynapseScene: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.offsetWidth * window.devicePixelRatio || 360);
    let height = (canvas.height = canvas.offsetHeight * window.devicePixelRatio || 240);

    // Synaptic Nodes Simulation
    const nodeCount = 28;
    interface SynapticNode {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      baseColor: string;
      glowColor: string;
      pulseSpeed: number;
      pulseOffset: number;
    }

    const nodes: SynapticNode[] = [];
    const colors = ['#38bdf8', '#818cf8', '#34d399', '#facc15', '#ec4899'];

    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.8 * window.devicePixelRatio,
        vy: (Math.random() - 0.5) * 0.8 * window.devicePixelRatio,
        radius: (Math.random() * 3 + 2) * window.devicePixelRatio,
        baseColor: colors[Math.floor(Math.random() * colors.length)],
        glowColor: colors[Math.floor(Math.random() * colors.length)],
        pulseSpeed: Math.random() * 0.05 + 0.02,
        pulseOffset: Math.random() * Math.PI * 2,
      });
    }

    // Electrical Impulse Sparks
    interface Spark {
      fromIdx: number;
      toIdx: number;
      progress: number;
      speed: number;
      color: string;
    }
    const sparks: Spark[] = [];

    let tick = 0;

    const render = () => {
      tick++;
      ctx.clearRect(0, 0, width, height);

      // 1. Draw glowing connecting axons (neural pathways)
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const maxDist = 95 * window.devicePixelRatio;

          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.45;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
            ctx.lineWidth = (1 - dist / maxDist) * 1.8 * window.devicePixelRatio;
            ctx.stroke();

            // Occasionally spawn action potential sparks
            if (Math.random() < 0.008 && sparks.length < 12) {
              sparks.push({
                fromIdx: i,
                toIdx: j,
                progress: 0,
                speed: 0.03 + Math.random() * 0.03,
                color: Math.random() > 0.5 ? '#facc15' : '#38bdf8',
              });
            }
          }
        }
      }

      // 2. Render Action Potential Sparks traveling along axons
      for (let k = sparks.length - 1; k >= 0; k--) {
        const s = sparks[k];
        s.progress += s.speed;
        if (s.progress >= 1) {
          sparks.splice(k, 1);
          continue;
        }

        const from = nodes[s.fromIdx];
        const to = nodes[s.toIdx];
        const sx = from.x + (to.x - from.x) * s.progress;
        const sy = from.y + (to.y - from.y) * s.progress;

        ctx.beginPath();
        ctx.arc(sx, sy, 3 * window.devicePixelRatio, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 10 * window.devicePixelRatio;
        ctx.fill();
        ctx.shadowBlur = 0; // reset
      }

      // 3. Render Synaptic Nodes (neurons)
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;

        // Bounce off canvas boundaries
        if (n.x < 10 || n.x > width - 10) n.vx *= -1;
        if (n.y < 10 || n.y > height - 10) n.vy *= -1;

        const pulse = Math.sin(tick * n.pulseSpeed + n.pulseOffset);
        const currentR = Math.max(1, n.radius + pulse * 1.5 * window.devicePixelRatio);

        // Outer glow aura
        ctx.beginPath();
        ctx.arc(n.x, n.y, currentR * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = n.glowColor;
        ctx.globalAlpha = 0.25 + pulse * 0.15;
        ctx.fill();
        ctx.globalAlpha = 1.0;

        // Core dot
        ctx.beginPath();
        ctx.arc(n.x, n.y, currentR, 0, Math.PI * 2);
        ctx.fillStyle = n.baseColor;
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="relative w-full max-w-[360px] h-[220px] mx-auto flex items-center justify-center select-none overflow-hidden rounded-3xl border border-[#223055] bg-gradient-to-b from-[#0e162c] via-[#0b1022] to-[#080b18] shadow-[0_8px_30px_rgba(0,0,0,0.8)]">
      {/* Interactive Neural Synapse Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Central 3D Cyber-Neuron Bio-Core */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        {/* Core Glowing Energy Halo */}
        <div className="absolute w-36 h-36 rounded-full bg-cyan-500/20 blur-2xl animate-pulse" />
        <div className="absolute w-28 h-28 rounded-full bg-purple-500/20 blur-xl animate-pulse" style={{ animationDelay: '1s' }} />

        {/* 3D Holographic Brain Neural Orb SVG */}
        <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center">
          {/* Rotating Quantum Accelerator Ring 1 */}
          <div
            className="absolute inset-0 rounded-full border-2 border-dashed border-cyan-400/40 animate-spin-slow"
            style={{ animationDuration: '20s' }}
          >
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#38bdf8]" />
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          </div>

          {/* Rotating Quantum Accelerator Ring 2 (Counter) */}
          <div
            className="absolute inset-2 rounded-full border border-dotted border-purple-400/50 animate-spin-reverse"
            style={{ animationDuration: '14s' }}
          >
            <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 rounded-full bg-purple-300 shadow-[0_0_8px_#c084fc]" />
            <div className="absolute top-1/2 -right-1 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-yellow-300 shadow-[0_0_8px_#facc15]" />
          </div>

          {/* Central Glossy Cybernetic Brain Core Sphere */}
          <div className="relative w-20 h-20 sm:w-22 sm:h-22 rounded-full bg-gradient-to-tr from-[#0284c7] via-[#0f172a] to-[#7c3aed] border-2 border-cyan-300/80 shadow-[0_0_25px_rgba(56,189,248,0.6)] flex items-center justify-center p-2 backdrop-blur-md">
            {/* 3D Neural Cortex Glyphs */}
            <svg viewBox="0 0 100 100" className="w-14 h-14 filter drop-shadow-[0_0_8px_#38bdf8]">
              {/* Left Hemisphere */}
              <path
                d="M48,22 Q30,18 24,35 Q18,50 25,65 Q32,80 48,82 Q42,65 42,50 Q42,35 48,22 Z"
                fill="none"
                stroke="#67e8f9"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <path
                d="M28,40 Q38,45 42,42 M25,56 Q35,55 42,58"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Right Hemisphere */}
              <path
                d="M52,22 Q70,18 76,35 Q82,50 75,65 Q68,80 52,82 Q58,65 58,50 Q58,35 52,22 Z"
                fill="none"
                stroke="#c084fc"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <path
                d="M72,40 Q62,45 58,42 M75,56 Q65,55 58,58"
                fill="none"
                stroke="#a855f7"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Synaptic Central Bridge */}
              <circle cx="50" cy="50" r="4.5" fill="#facc15" filter="drop-shadow(0 0 6px #facc15)" />
              <line x1="50" y1="26" x2="50" y2="76" stroke="#facc15" strokeWidth="2" strokeDasharray="3,2" />
            </svg>
          </div>
        </div>

        {/* Telemetry Badge below Core */}
        <div className="mt-1 flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#131b31]/90 border border-[#2b3a63] text-[10px] font-mono text-cyan-300 font-bold shadow-md">
          <Activity className="w-3 h-3 text-[#facc15] animate-pulse" />
          <span>NEURAL SYNAPSE MATRIX • ACTIVE</span>
        </div>
      </div>

      {/* Floating Crystal Nodes on Left and Right corners */}
      <div className="absolute bottom-2 left-3 flex items-center gap-1 bg-[#10172c]/80 border border-[#223055] px-2 py-0.5 rounded-lg text-[9px] font-mono text-slate-300">
        <Zap className="w-3 h-3 text-[#facc15]" />
        <span>100% Synced</span>
      </div>

      <div className="absolute bottom-2 right-3 flex items-center gap-1 bg-[#10172c]/80 border border-[#223055] px-2 py-0.5 rounded-lg text-[9px] font-mono text-slate-300">
        <Sparkles className="w-3 h-3 text-cyan-400" />
        <span>Synaptic Hash: OK</span>
      </div>
    </div>
  );
};
