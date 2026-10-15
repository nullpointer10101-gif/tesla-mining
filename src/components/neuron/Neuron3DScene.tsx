import React, { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles, Html } from '@react-three/drei';
import { createSomaMaterial } from './somaShader';
import { generateDendriteBranches, createPulses, BranchData, PulseParticle } from './dendriteData';

interface Neuron3DSceneProps {
  power: number;
  tapTrigger: number; // Increment on each tap to fire tap response
  tilt: { x: number; y: number };
  onMineTap?: () => void;
}

export const Neuron3DScene: React.FC<Neuron3DSceneProps> = ({
  power,
  tapTrigger,
  tilt,
  onMineTap,
}) => {
  const rootGroupRef = useRef<THREE.Group>(null);
  const somaMeshRef = useRef<THREE.Mesh>(null);
  const nucleusMeshRef = useRef<THREE.Mesh>(null);
  const shockwaveRef = useRef<THREE.Mesh>(null);
  const dendriteGroupRef = useRef<THREE.Group>(null);
  const orbitGroup1Ref = useRef<THREE.Group>(null);
  const orbitGroup2Ref = useRef<THREE.Group>(null);

  // 1. Procedural Dendrites & Pulses (Generated ONCE)
  const { branches, synapseTips } = useMemo(() => generateDendriteBranches(), []);
  const pulses = useMemo(() => createPulses(branches.length, power), [branches.length, power]);

  // 2. Custom Soma Fresnel Material
  const somaMaterial = useMemo(() => createSomaMaterial(), []);

  // 3. Dendrite Gradient Material
  const dendriteMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color('#38bdf8'),
      emissive: new THREE.Color('#6366f1'),
      emissiveIntensity: 0.5,
      roughness: 0.2,
      metalness: 0.6,
      transparent: true,
      opacity: 0.85,
    });
  }, []);

  // 4. Synapse Node Material
  const synapseMaterial = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38bdf8'),
    });
  }, []);

  // 5. Nucleus Heartbeat Material
  const nucleusMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ff9f43'),
      emissive: new THREE.Color('#f97316'),
      emissiveIntensity: 1.2,
      roughness: 0.1,
    });
  }, []);

  // 6. Shockwave Material
  const shockwaveMaterial = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38bdf8'),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
  }, []);

  // Tap animation spring & glow physics
  const tapAnimRef = useRef({
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    glow: 0,
    shockwaveScale: 0.2,
    shockwaveOpacity: 0,
    velocity: 0,
  });

  // Watch tapTrigger
  useEffect(() => {
    if (tapTrigger === 0) return;
    const anim = tapAnimRef.current;
    // Squish on tap
    anim.scaleX = 1.15;
    anim.scaleY = 0.82;
    anim.scaleZ = 1.15;
    anim.velocity = 0;
    anim.glow = 1.2;
    anim.shockwaveScale = 0.4;
    anim.shockwaveOpacity = 0.9;
  }, [tapTrigger]);

  // Dynamic Pulse Mesh Instancing / References
  const pulseMeshRefs = useRef<(THREE.Mesh | null)[]>([]);

  // Frame Loop
  useFrame((state, delta) => {
    const time = state.clock.getElapsedTime();

    // A. Smooth Parallax Tilt from Pointer / DeviceOrientation
    if (rootGroupRef.current) {
      rootGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.y,
        tilt.x * 0.25,
        0.1
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.x,
        -tilt.y * 0.25,
        0.1
      );
    }

    // B. Spring Physics for Squish & Return
    const anim = tapAnimRef.current;
    const springK = 35; // stiffness
    const damping = 7;  // damping factor
    const displacement = anim.scaleY - 1.0;
    const force = -springK * displacement - damping * anim.velocity;
    anim.velocity += force * delta;
    anim.scaleY += anim.velocity * delta;
    anim.scaleX = 1.0 + (1.0 - anim.scaleY) * 0.5;
    anim.scaleZ = anim.scaleX;

    // Decay glow
    anim.glow = Math.max(0, anim.glow - delta * 3.5);

    // Expand shockwave
    if (anim.shockwaveOpacity > 0.01) {
      anim.shockwaveScale += delta * 4.2;
      anim.shockwaveOpacity = Math.max(0, anim.shockwaveOpacity - delta * 2.8);
      if (shockwaveRef.current) {
        shockwaveRef.current.scale.set(anim.shockwaveScale, anim.shockwaveScale, 1);
        shockwaveMaterial.opacity = anim.shockwaveOpacity;
      }
    } else if (shockwaveRef.current) {
      shockwaveMaterial.opacity = 0;
    }

    // C. Soma Breathing & Shader Uniforms
    const breath = 1.0 + Math.sin(time * 1.8) * 0.025;
    if (somaMeshRef.current) {
      somaMeshRef.current.scale.set(
        anim.scaleX * breath,
        anim.scaleY * breath,
        anim.scaleZ * breath
      );
    }

    somaMaterial.uniforms.uTime.value = time;
    somaMaterial.uniforms.uTapGlow.value = anim.glow;

    // D. Nucleus Heartbeat (~1.2s cycle)
    const heartCycle = (time % 1.2) / 1.2;
    const heartPulse = heartCycle < 0.25 ? Math.sin(heartCycle * Math.PI * 4) * 0.12 : 0;
    if (nucleusMeshRef.current) {
      const nScale = (0.42 + heartPulse + anim.glow * 0.1) * breath;
      nucleusMeshRef.current.scale.set(nScale, nScale, nScale);
      nucleusMaterial.emissiveIntensity = 1.2 + heartPulse * 2.0 + anim.glow * 1.5;
    }

    // E. Dendrite Gentle Sway
    if (dendriteGroupRef.current) {
      dendriteGroupRef.current.rotation.z = Math.sin(time * 0.8) * 0.04;
      dendriteGroupRef.current.rotation.y = Math.cos(time * 0.6) * 0.04;
    }

    // F. Travelling Signal Pulses
    pulses.forEach((pulse, idx) => {
      const mesh = pulseMeshRefs.current[idx];
      if (!mesh) return;

      const branch = branches[pulse.branchIndex];
      if (!branch) return;

      // Progress along curve
      const t = (pulse.offset + time * pulse.speed) % 1.0;
      const pos = branch.curve.getPointAt(t);
      mesh.position.copy(pos);

      // Pulse glows brighter as it approaches tip
      const tipFactor = Math.sin(t * Math.PI);
      mesh.scale.setScalar((0.05 + tipFactor * 0.04) * (1 + anim.glow * 0.8));
    });

    // G. 3D Orbiting Rings & Satellites
    if (orbitGroup1Ref.current) {
      orbitGroup1Ref.current.rotation.z = time * 0.75;
    }
    if (orbitGroup2Ref.current) {
      orbitGroup2Ref.current.rotation.z = -time * 0.65;
    }
  });

  return (
    <group ref={rootGroupRef}>
      {/* Gentle Floating Bob */}
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.3}>
        {/* Central Bioluminescent Soma Cell Body */}
        <mesh
          ref={somaMeshRef}
          material={somaMaterial}
          onClick={(e) => {
            e.stopPropagation();
            onMineTap?.();
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            onMineTap?.();
          }}
        >
          <sphereGeometry args={[0.95, 36, 36]} />

          {/* Center-Lower Crisp TH/s Label Overlay */}
          <Html position={[0, -0.42, 0.9]} center distanceFactor={4.5} className="pointer-events-none select-none">
            <div className="font-mono font-black text-[#34d399] text-[13px] tracking-wider drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] whitespace-nowrap bg-[#040816]/65 px-2 py-0.5 rounded-full border border-emerald-500/30">
              {power.toLocaleString()} TH/s
            </div>
          </Html>
        </mesh>

        {/* Emissive Nucleus in Center */}
        <mesh ref={nucleusMeshRef} material={nucleusMaterial} position={[0, 0, 0]}>
          <sphereGeometry args={[1, 24, 24]} />
          
          {/* Lightning-Bolt Emblem Facing Camera */}
          <Html position={[0, 0, 0.55]} center distanceFactor={4.5} className="pointer-events-none select-none">
            <div className="text-xl sm:text-2xl drop-shadow-[0_0_8px_#f59e0b] filter">
              ⚡
            </div>
          </Html>
        </mesh>

        {/* Tap Shockwave Expanding Ring */}
        <mesh ref={shockwaveRef} material={shockwaveMaterial} position={[0, 0, 0.05]}>
          <ringGeometry args={[0.9, 1.05, 32]} />
        </mesh>

        {/* Branching Dendrites Group */}
        <group ref={dendriteGroupRef}>
          {branches.map((b) => (
            <mesh key={b.id} geometry={b.geometry} material={dendriteMaterial} />
          ))}

          {/* Synapse Nodes at Tips */}
          {synapseTips.map((tip, idx) => (
            <mesh key={`synapse-${idx}`} position={tip} material={synapseMaterial}>
              <sphereGeometry args={[0.045, 12, 12]} />
            </mesh>
          ))}

          {/* Electric Signal Pulses Travelling along Curves */}
          {pulses.map((pulse, idx) => (
            <mesh
              key={`pulse-${idx}`}
              ref={(el) => {
                pulseMeshRefs.current[idx] = el;
              }}
            >
              <sphereGeometry args={[1, 8, 8]} />
              <meshBasicMaterial color={pulse.color} />
            </mesh>
          ))}
        </group>

        {/* 3D Orbiting Ring 1 (Tilted 35 deg, Carrying Gold Node) */}
        <group rotation={[0.6, 0.25, 0]}>
          <mesh>
            <torusGeometry args={[1.5, 0.012, 12, 48]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.45} />
          </mesh>
          <group ref={orbitGroup1Ref}>
            <mesh position={[1.5, 0, 0]}>
              <sphereGeometry args={[0.055, 12, 12]} />
              <meshBasicMaterial color="#facc15" />
            </mesh>
          </group>
        </group>

        {/* 3D Orbiting Ring 2 (Tilted -45 deg, Carrying Cyan Node) */}
        <group rotation={[-0.7, 0.8, 0.3]}>
          <mesh>
            <torusGeometry args={[1.65, 0.012, 12, 48]} />
            <meshBasicMaterial color="#c084fc" transparent opacity={0.45} />
          </mesh>
          <group ref={orbitGroup2Ref}>
            <mesh position={[1.65, 0, 0]}>
              <sphereGeometry args={[0.055, 12, 12]} />
              <meshBasicMaterial color="#38bdf8" />
            </mesh>
          </group>
        </group>

        {/* Ambient Floating Sparkles */}
        <Sparkles
          count={22}
          scale={3.2}
          size={2.2}
          speed={0.4}
          color="#38bdf8"
        />
      </Float>
    </group>
  );
};
