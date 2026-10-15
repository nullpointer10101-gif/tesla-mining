import * as THREE from 'three';

export interface BranchData {
  id: string;
  curve: THREE.CatmullRomCurve3;
  geometry: THREE.TubeGeometry;
  tipPosition: THREE.Vector3;
  length: number;
}

export interface PulseParticle {
  branchIndex: number;
  offset: number; // 0 to 1
  speed: number;
  color: string;
}

// Procedural seeded pseudo-random generator
function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export function generateDendriteBranches(): {
  branches: BranchData[];
  synapseTips: THREE.Vector3[];
} {
  const branches: BranchData[] = [];
  const synapseTips: THREE.Vector3[] = [];

  const mainBranchCount = 8;
  const baseRadius = 0.95; // Radius of soma

  // 1. Generate 8 primary curved branches
  for (let i = 0; i < mainBranchCount; i++) {
    const angle = (i / mainBranchCount) * Math.PI * 2 + (seededRandom(i * 13) - 0.5) * 0.4;
    const elevation = ((i % 2 === 0 ? 1 : -1) * 0.35) + (seededRandom(i * 29) - 0.5) * 0.3;

    // Normal direction vector
    const dir = new THREE.Vector3(
      Math.cos(angle) * Math.cos(elevation),
      Math.sin(elevation),
      Math.sin(angle) * Math.cos(elevation)
    ).normalize();

    // Start slightly beneath soma surface
    const p0 = dir.clone().multiplyScalar(baseRadius * 0.9);

    // Mid points curving naturally
    const midDistance1 = baseRadius + 0.35 + seededRandom(i * 7) * 0.2;
    const p1 = dir.clone().multiplyScalar(midDistance1);
    p1.x += (seededRandom(i * 11) - 0.5) * 0.25;
    p1.y += (seededRandom(i * 17) - 0.5) * 0.25;
    p1.z += (seededRandom(i * 23) - 0.5) * 0.25;

    const midDistance2 = midDistance1 + 0.45 + seededRandom(i * 31) * 0.2;
    const p2 = dir.clone().multiplyScalar(midDistance2);
    p2.x += (seededRandom(i * 37) - 0.5) * 0.3;
    p2.y += (seededRandom(i * 41) - 0.5) * 0.3;
    p2.z += (seededRandom(i * 43) - 0.5) * 0.3;

    // Tip point
    const tipDistance = midDistance2 + 0.4 + seededRandom(i * 47) * 0.2;
    const p3 = dir.clone().multiplyScalar(tipDistance);
    p3.x += (seededRandom(i * 53) - 0.5) * 0.2;
    p3.y += (seededRandom(i * 59) - 0.5) * 0.2;

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3], false, 'centripetal');
    // Tube geometry with 16 segments and small radius
    const geometry = new THREE.TubeGeometry(curve, 16, 0.038, 6, false);

    branches.push({
      id: `main-${i}`,
      curve,
      geometry,
      tipPosition: p3,
      length: curve.getLength(),
    });

    synapseTips.push(p3);

    // 2. Generate secondary sub-branches branching off 4 of the main branches
    if (i % 2 === 0) {
      const splitPoint = curve.getPointAt(0.55);
      const subDir = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (i % 4 === 0 ? 0.6 : -0.6));
      subDir.y += (seededRandom(i * 61) - 0.5) * 0.4;
      subDir.normalize();

      const subP1 = splitPoint.clone().add(subDir.clone().multiplyScalar(0.28));
      const subP2 = splitPoint.clone().add(subDir.clone().multiplyScalar(0.55));
      subP2.y += (seededRandom(i * 67) - 0.5) * 0.2;

      const subCurve = new THREE.CatmullRomCurve3([splitPoint, subP1, subP2], false, 'centripetal');
      const subGeometry = new THREE.TubeGeometry(subCurve, 12, 0.024, 6, false);

      branches.push({
        id: `sub-${i}`,
        curve: subCurve,
        geometry: subGeometry,
        tipPosition: subP2,
        length: subCurve.getLength(),
      });

      synapseTips.push(subP2);
    }
  }

  return { branches, synapseTips };
}

// Generate pulse particle instances
export function createPulses(branchCount: number, power: number): PulseParticle[] {
  // Speed and count scale subtly with power
  const baseCount = Math.min(24, Math.max(12, Math.floor(12 + (power / 10000))));
  const pulses: PulseParticle[] = [];

  for (let i = 0; i < baseCount; i++) {
    pulses.push({
      branchIndex: i % branchCount,
      offset: (i / baseCount),
      speed: 0.35 + (power / 100000) * 0.15 + (seededRandom(i * 19) * 0.1),
      color: i % 3 === 0 ? '#38bdf8' : i % 3 === 1 ? '#c084fc' : '#facc15',
    });
  }

  return pulses;
}
