import * as THREE from 'three';

export const somaVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec2 vUv;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const somaFragmentShader = /* glsl */ `
  uniform vec3 uColorBody;    // Violet #8b5cf6
  uniform vec3 uColorRim;     // Cyan #38bdf8
  uniform vec3 uColorCore;    // Magenta #d946ef
  uniform float uFresnelBias;
  uniform float uFresnelScale;
  uniform float uFresnelPower;
  uniform float uTime;
  uniform float uTapGlow;

  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec2 vUv;
  varying vec3 vWorldPosition;

  void main() {
    vec3 viewDir = normalize(vViewPosition);
    vec3 normal = normalize(vNormal);

    // Fresnel rim intensity
    float fresnel = uFresnelBias + uFresnelScale * pow(1.0 - max(dot(viewDir, normal), 0.0), uFresnelPower);
    fresnel = clamp(fresnel, 0.0, 1.0);

    // Bioluminescent internal fluid flow caustics
    float wave1 = sin(vUv.x * 10.0 + uTime * 2.2) * cos(vUv.y * 10.0 - uTime * 1.8);
    float wave2 = cos(vUv.x * 16.0 - uTime * 1.4) * sin(vUv.y * 14.0 + uTime * 2.0);
    float caustics = clamp((wave1 + wave2) * 0.25 + 0.35, 0.0, 1.0);

    // Color gradient mixing: inner violet -> magenta caustic -> bright cyan rim
    vec3 baseColor = mix(uColorBody, uColorCore, caustics);
    vec3 finalColor = mix(baseColor, uColorRim, fresnel);

    // Tap surge highlight
    finalColor += uColorRim * (uTapGlow * 1.2);
    finalColor += vec3(0.9, 0.95, 1.0) * (pow(fresnel, 3.0) * 0.4);

    // Glass translucency alpha
    float alpha = mix(0.48, 0.92, fresnel) + uTapGlow * 0.25;
    gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 1.0));
  }
`;

export function createSomaMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: somaVertexShader,
    fragmentShader: somaFragmentShader,
    uniforms: {
      uColorBody: { value: new THREE.Color('#7c3aed') }, // Rich violet
      uColorRim: { value: new THREE.Color('#38bdf8') },  // Cyan rim
      uColorCore: { value: new THREE.Color('#d946ef') }, // Magenta core caustics
      uFresnelBias: { value: 0.12 },
      uFresnelScale: { value: 1.15 },
      uFresnelPower: { value: 2.5 },
      uTime: { value: 0 },
      uTapGlow: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
  });
}
