import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { triggerHaptic } from '../utils/telegram';

interface PhaserNeuronSceneProps {
  power: number;
  isActive: boolean;
  onMineTap?: (minedAmount: number) => void;
}

export const PhaserNeuronScene: React.FC<PhaserNeuronSceneProps> = ({
  power,
  isActive,
  onMineTap,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const onMineTapRef = useRef(onMineTap);

  useEffect(() => {
    onMineTapRef.current = onMineTap;
  }, [onMineTap]);

  useEffect(() => {
    if (!containerRef.current) return;

    const width = Math.min(360, containerRef.current.clientWidth || 340);
    const height = 240;

    class NeuronScene extends Phaser.Scene {
      private coreSphere!: Phaser.GameObjects.Arc;
      private coreGlow!: Phaser.GameObjects.Arc;
      private ring1!: Phaser.GameObjects.Graphics;
      private ring2!: Phaser.GameObjects.Graphics;
      private particles!: Phaser.GameObjects.Particles.ParticleEmitter;
      private angle1: number = 0;
      private angle2: number = 0;
      private pulseScale: number = 1;
      private pulseDir: number = 0.005;

      constructor() {
        super({ key: 'NeuronScene' });
      }

      preload() {
        // Generate particle texture dynamically in-memory
        const gfx = this.make.graphics({ x: 0, y: 0 });
        gfx.fillStyle(0x38bdf8, 1);
        gfx.fillCircle(4, 4, 4);
        gfx.generateTexture('cyan_spark', 8, 8);
        gfx.destroy();

        const gfxGold = this.make.graphics({ x: 0, y: 0 });
        gfxGold.fillStyle(0xfacc15, 1);
        gfxGold.fillCircle(4, 4, 4);
        gfxGold.generateTexture('gold_spark', 8, 8);
        gfxGold.destroy();
      }

      create() {
        const cx = width / 2;
        const cy = height / 2;

        // 1. Ambient Background Pulse Glow
        this.coreGlow = this.add.circle(cx, cy, 75, 0x0284c7, 0.25);

        // 2. Outer Rotating Quantum Rings Graphics
        this.ring1 = this.add.graphics();
        this.ring2 = this.add.graphics();

        // 3. Central Synaptic Core Sphere
        this.coreSphere = this.add.circle(cx, cy, 52, 0x091428, 0.95);
        this.coreSphere.setStrokeStyle(3, 0x38bdf8, 0.9);
        this.coreSphere.setInteractive({ useHandCursor: true });

        // Inner glowing core symbol / icon
        const brainIcon = this.add.text(cx, cy - 8, '⚡', {
          fontSize: '32px',
          align: 'center',
        }).setOrigin(0.5);

        // Subtext inside core
        this.add.text(cx, cy + 20, `${power.toLocaleString()} TH/s`, {
          fontSize: '11px',
          fontFamily: 'Chakra Petch, monospace',
          fontStyle: 'bold',
          color: '#34d399',
        }).setOrigin(0.5);

        // 4. Spark Particle Emitter
        this.particles = this.add.particles(cx, cy, 'cyan_spark', {
          speed: { min: 20, max: 70 },
          scale: { start: 0.8, end: 0 },
          alpha: { start: 1, end: 0 },
          lifespan: 1400,
          frequency: isActive ? 120 : 600,
          blendMode: 'ADD',
        });

        // 5. Interactive Click / Tap Optimistic Feedback
        const handleTap = (pointer: Phaser.Input.Pointer) => {
          triggerHaptic('light');

          // Elastic bounce
          this.tweens.add({
            targets: [this.coreSphere, brainIcon],
            scaleX: 0.9,
            scaleY: 0.9,
            duration: 80,
            yoyo: true,
            ease: 'Quad.easeInOut',
          });

          // Burst of sparks
          this.particles.explode(15, pointer.x, pointer.y);

          // Shockwave ripple
          const ripple = this.add.circle(pointer.x, pointer.y, 10, 0x38bdf8, 0.6);
          this.tweens.add({
            targets: ripple,
            radius: 80,
            alpha: 0,
            duration: 500,
            onComplete: () => ripple.destroy(),
          });

          // Floating score feedback: "+0.005 NEURON"
          const reward = (power / 10000) * 0.001;
          const floatText = this.add.text(pointer.x, pointer.y - 15, `+${reward.toFixed(5)} NEURON`, {
            fontSize: '13px',
            fontFamily: 'Chakra Petch, monospace',
            fontStyle: 'bold',
            color: '#38bdf8',
            stroke: '#030712',
            strokeThickness: 3,
          }).setOrigin(0.5);

          this.tweens.add({
            targets: floatText,
            y: pointer.y - 65,
            alpha: 0,
            duration: 900,
            ease: 'Cubic.easeOut',
            onComplete: () => floatText.destroy(),
          });

          // Fire React callback for optimistic state update!
          onMineTapRef.current?.(reward);
        };

        this.coreSphere.on('pointerdown', handleTap);
        this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, cx, cy);
          if (dist < 100) {
            handleTap(pointer);
          }
        });
      }

      update() {
        const cx = width / 2;
        const cy = height / 2;

        this.angle1 += isActive ? 0.025 : 0.008;
        this.angle2 -= isActive ? 0.035 : 0.012;

        this.pulseScale += this.pulseDir;
        if (this.pulseScale > 1.1) this.pulseDir = -0.004;
        if (this.pulseScale < 0.92) this.pulseDir = 0.004;

        this.coreGlow.setScale(this.pulseScale);

        // Draw Orbit Ring 1 (Cyan with satellite node)
        this.ring1.clear();
        this.ring1.lineStyle(2, 0x38bdf8, 0.6);
        this.ring1.strokeEllipse(cx, cy, 180, 80);

        const node1X = cx + Math.cos(this.angle1) * 90;
        const node1Y = cy + Math.sin(this.angle1) * 40;
        this.ring1.fillStyle(0xfacc15, 1);
        this.ring1.fillCircle(node1X, node1Y, 5);

        // Draw Orbit Ring 2 (Purple with satellite node)
        this.ring2.clear();
        this.ring2.lineStyle(2, 0xc084fc, 0.6);
        this.ring2.strokeEllipse(cx, cy, 80, 180);

        const node2X = cx + Math.cos(this.angle2) * 40;
        const node2Y = cy + Math.sin(this.angle2) * 90;
        this.ring2.fillStyle(0x34d399, 1);
        this.ring2.fillCircle(node2X, node2Y, 5);
      }
    }

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: width,
      height: height,
      transparent: true,
      physics: {
        default: 'arcade',
      },
      scene: NeuronScene,
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, [power, isActive]);

  return (
    <div className="relative w-full flex flex-col items-center justify-center select-none my-0.5">
      <div
        ref={containerRef}
        className="w-full flex items-center justify-center cursor-pointer relative"
        style={{ height: '240px' }}
      />
      <div
        className="text-[10px] sm:text-[11px] font-game text-cyan-300 uppercase tracking-widest bg-[#060a18]/85 px-3 py-0.5 rounded-full backdrop-blur-md shadow-md -mt-2 pointer-events-none"
        style={{ border: '1px solid rgba(56, 189, 248, 0.35)' }}
      >
        TAP SYNAPSE CORE TO MINE
      </div>
    </div>
  );
};
