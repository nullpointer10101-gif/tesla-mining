import React, { useRef, useEffect } from 'react';

interface Interactive3DNeuralCoreProps {
  power: number;
  isActive: boolean;
  onTap?: () => void;
}

interface Node3D {
  x: number;
  y: number;
  z: number;
  baseRadius: number;
  pulsePhase: number;
}

interface PulsePacket {
  startNode: number;
  endNode: number;
  progress: number;
  speed: number;
  color: string;
}

export const Interactive3DNeuralCore: React.FC<Interactive3DNeuralCoreProps> = ({
  power,
  isActive,
  onTap,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || 320);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 260);

    const handleResize = () => {
      if (!canvas.parentElement) return;
      width = canvas.width = canvas.parentElement.clientWidth;
      height = canvas.height = canvas.parentElement.clientHeight;
    };
    window.addEventListener('resize', handleResize);

    // 1. Generate 3D Neural Nodes on a Fibonacci Sphere
    const nodeCount = 52;
    const sphereRadius = Math.min(width, height) * 0.36;
    const nodes: Node3D[] = [];
    const phi = Math.PI * (3 - Math.sqrt(5)); // Golden angle

    for (let i = 0; i < nodeCount; i++) {
      const y = 1 - (i / (nodeCount - 1)) * 2; // y goes from 1 to -1
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = phi * i;
      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;

      nodes.push({
        x: x * sphereRadius,
        y: y * sphereRadius,
        z: z * sphereRadius,
        baseRadius: 2.2 + Math.random() * 2,
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }

    // 2. Data transmission packets moving along synapses
    const packets: PulsePacket[] = [];
    for (let i = 0; i < 8; i++) {
      packets.push({
        startNode: Math.floor(Math.random() * nodeCount),
        endNode: Math.floor(Math.random() * nodeCount),
        progress: Math.random(),
        speed: 0.008 + Math.random() * 0.012,
        color: Math.random() > 0.5 ? '#38bdf8' : '#f43f5e',
      });
    }

    let rotY = 0;
    let rotX = 0.2;
    const rotSpeedY = isActive ? 0.009 : 0.003;
    const rotSpeedX = isActive ? 0.004 : 0.001;
    const connectionDist = sphereRadius * 0.85;

    // 3. Render Loop
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      const centerX = width / 2;
      const centerY = height / 2 - 6;

      rotY += rotSpeedY;
      rotX += rotSpeedX;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Project 3D nodes to 2D
      const projected = nodes.map((node) => {
        // Rotate around Y
        const x1 = node.x * cosY - node.z * sinY;
        const z1 = node.z * cosY + node.x * sinY;

        // Rotate around X
        const y2 = node.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + node.y * sinX;

        // Perspective projection
        const fov = 350;
        const scale = fov / (fov + z2 + 80);
        const px = centerX + x1 * scale;
        const py = centerY + y2 * scale;

        return {
          px,
          py,
          scale,
          z: z2,
          baseRadius: node.baseRadius,
        };
      });

      // Ambient Central Quantum Glow
      const ambientGlow = ctx.createRadialGradient(
        centerX,
        centerY,
        10,
        centerX,
        centerY,
        sphereRadius * 1.2
      );
      ambientGlow.addColorStop(0, isActive ? 'rgba(56, 189, 248, 0.22)' : 'rgba(100, 116, 139, 0.1)');
      ambientGlow.addColorStop(0.5, isActive ? 'rgba(168, 85, 247, 0.12)' : 'rgba(100, 116, 139, 0.05)');
      ambientGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ambientGlow;
      ctx.fillRect(0, 0, width, height);

      // Draw Synaptic Connection Lines
      ctx.lineWidth = 1;
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const p1 = projected[i];
          const p2 = projected[j];

          const dx = p1.px - p2.px;
          const dy = p1.py - p2.py;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < connectionDist) {
            const alpha = (1 - dist / connectionDist) * 0.45 * Math.max(0.1, (p1.scale + p2.scale) / 2);
            ctx.strokeStyle =
              (p1.z + p2.z) > 0
                ? `rgba(56, 189, 248, ${alpha})`
                : `rgba(168, 85, 247, ${alpha * 0.8})`;

            ctx.beginPath();
            ctx.moveTo(p1.px, p1.py);
            ctx.lineTo(p2.px, p2.py);
            ctx.stroke();
          }
        }
      }

      // Draw Data Pulse Packets
      packets.forEach((packet) => {
        packet.progress += packet.speed;
        if (packet.progress >= 1) {
          packet.progress = 0;
          packet.startNode = Math.floor(Math.random() * nodeCount);
          packet.endNode = Math.floor(Math.random() * nodeCount);
        }

        const p1 = projected[packet.startNode];
        const p2 = projected[packet.endNode];
        const curX = p1.px + (p2.px - p1.px) * packet.progress;
        const curY = p1.py + (p2.py - p1.py) * packet.progress;

        ctx.fillStyle = packet.color;
        ctx.shadowColor = packet.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(curX, curY, 2.5 * p1.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Sort nodes by Z depth so front nodes render over back nodes
      const sortedIndices = projected
        .map((p, idx) => ({ idx, z: p.z }))
        .sort((a, b) => a.z - b.z);

      // Draw Nodes
      sortedIndices.forEach(({ idx }) => {
        const p = projected[idx];
        const r = Math.max(1.2, p.baseRadius * p.scale);

        // Glow
        if (p.z > 0 && isActive) {
          const glowGrad = ctx.createRadialGradient(p.px, p.py, 0, p.px, p.py, r * 3);
          glowGrad.addColorStop(0, 'rgba(56, 189, 248, 0.9)');
          glowGrad.addColorStop(0.4, 'rgba(168, 85, 247, 0.4)');
          glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = glowGrad;
          ctx.beginPath();
          ctx.arc(p.px, p.py, r * 3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Core Dot
        ctx.fillStyle = p.z > 0 ? '#ffffff' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(p.px, p.py, r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw Outer 3D Holographic Quantum Ring
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(rotY * 0.5);
      ctx.scale(1, 0.35);
      ctx.strokeStyle = isActive ? 'rgba(56, 189, 248, 0.45)' : 'rgba(100, 116, 139, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, sphereRadius * 1.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [isActive]);

  return (
    <div
      onClick={onTap}
      className="relative w-full max-w-[340px] h-[260px] flex items-center justify-center my-auto cursor-pointer select-none group"
    >
      {/* 1. Canvas 3D Neural Mesh */}
      <canvas
        ref={canvasRef}
        className="w-full h-full block relative z-10 filter drop-shadow-[0_0_20px_rgba(56,189,248,0.4)]"
      />

      {/* 2. Top-Center Neural Hologram HUD Overlay */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
        <div className="flex items-center gap-2 bg-[#060b18]/85 border border-cyan-500/40 px-3 py-1 rounded-full shadow-[0_2px_12px_rgba(6,182,212,0.3)] backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <span className="text-[11px] font-mono font-black text-cyan-200 tracking-wider uppercase">
            SYNAPSE MATRIX • {power.toLocaleString()} TH/s
          </span>
        </div>
      </div>

      {/* 3. Bottom Tap Indicator Hint */}
      <div className="absolute bottom-1 left-1/2 -translate-x-1/2 z-20 pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity">
        <span className="text-[10px] font-mono text-cyan-400/80 tracking-widest uppercase bg-[#070d1e]/80 px-2.5 py-0.5 rounded-full border border-cyan-800/40">
          ● REAL-TIME QUANTUM SYNC
        </span>
      </div>
    </div>
  );
};
