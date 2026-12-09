import * as THREE from 'three';

export interface PanoramaShaderUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uMap: THREE.IUniform<THREE.Texture>;
  uOpacity: THREE.IUniform<number>;
  uEraMix: THREE.IUniform<number>;
  uTime: THREE.IUniform<number>;
  uFlashlight: THREE.IUniform<number>;
  uPointerUv: THREE.IUniform<THREE.Vector2>;
  uRippleUv: THREE.IUniform<THREE.Vector2>;
  uRippleAge: THREE.IUniform<number>;
  uAspect: THREE.IUniform<number>;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec4 vClipPos;
  void main() {
    vUv = uv;
    vClipPos = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = vClipPos;
  }
`;

/**
 * Custom GLSL shader for 360° panoramas featuring:
 * - Pixel-accurate raw sRGB Daylight pass-through (uEraMix = 0)
 * - Golden 1903 Lanterns twilight grade (uEraMix = 1)
 * - Physical concentric screen-space Pond Ripple refraction on click (uRippleAge)
 * - Interactive Museum Flashlight / Torch architectural spotlight (uFlashlight)
 */
const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uEraMix;
  uniform float uTime;
  uniform float uFlashlight;
  uniform vec2 uPointerUv;
  uniform vec2 uRippleUv;
  uniform float uRippleAge;
  uniform float uAspect;
  varying vec2 vUv;
  varying vec4 vClipPos;

  void main() {
    vec2 screenUv = (vClipPos.xy / max(vClipPos.w, 0.0001)) * 0.5 + 0.5;
    vec2 sampleUv = vUv;

    // Interactive WebGL Pond Ripple wave refraction
    float rippleHighlight = 0.0;
    if (uRippleAge >= 0.0 && uRippleAge < 2.2) {
      vec2 rDelta = (screenUv - uRippleUv) * vec2(uAspect, 1.0);
      float rDist = length(rDelta);
      float waveRadius = uRippleAge * 0.48;
      float ringEnv = exp(-abs(rDist - waveRadius) * 16.0) * exp(-uRippleAge * 1.65);
      float wave = sin((rDist - waveRadius) * 64.0) * ringEnv;
      vec2 dir = rDelta / max(rDist, 0.0001);
      sampleUv += dir * wave * 0.011;
      rippleHighlight = max(0.0, wave) * 0.24;
    }

    vec4 texel = texture2D(uMap, sampleUv);
    vec3 originalSrgb = clamp(texel.rgb + vec3(rippleHighlight * 0.95, rippleHighlight, rippleHighlight * 1.1), 0.0, 1.0);

    float mixAmt = clamp(uEraMix, 0.0, 1.0);
    vec3 finalColor = originalSrgb;

    if (mixAmt > 0.001) {
      vec3 linearColor = pow(max(originalSrgb, vec3(0.0)), vec3(2.2));
      float luma = dot(linearColor, vec3(0.2126, 0.7152, 0.0722));
      float skyMask = smoothstep(0.50, 0.88, vUv.y);
      float waterMask = smoothstep(0.46, 0.30, vUv.y) * smoothstep(0.05, 0.25, vUv.y);

      vec3 twilightSky = vec3(0.015, 0.028, 0.075);
      vec3 lanternGold = vec3(1.22, 0.86, 0.48);

      vec3 eraLinear = mix(linearColor, mix(linearColor * 0.45, twilightSky, 0.45), skyMask);
      eraLinear = mix(
        eraLinear * vec3(0.92, 0.80, 0.72),
        eraLinear * lanternGold,
        smoothstep(0.18, 0.65, luma)
      );

      float shimmer = sin(vUv.x * 95.0 + uTime * 1.4) * cos(vUv.y * 60.0 - uTime * 0.9);
      eraLinear += vec3(0.06, 0.04, 0.018) * waterMask * max(0.0, shimmer) * smoothstep(0.08, 0.45, luma);

      vec3 eraSrgb = pow(max(eraLinear, vec3(0.0)), vec3(1.0 / 2.2));
      finalColor = mix(originalSrgb, eraSrgb, mixAmt);
    }

    // Flashlight / Architectural Torch Spotlight Mode
    float flashAmt = clamp(uFlashlight, 0.0, 1.0);
    if (flashAmt > 0.005) {
      vec2 fDelta = (screenUv - uPointerUv) * vec2(uAspect, 1.0);
      float fDist = length(fDelta);
      float innerSpot = smoothstep(0.28, 0.04, fDist);
      float outerHalo = smoothstep(0.52, 0.14, fDist);
      vec3 lit = finalColor * (1.22 + 0.12 * innerSpot) + vec3(0.09, 0.065, 0.025) * innerSpot;
      vec3 dim = finalColor * 0.16;
      vec3 torchColor = mix(dim, lit, clamp(innerSpot * 0.85 + outerHalo * 0.35, 0.0, 1.0));
      finalColor = mix(finalColor, torchColor, flashAmt);
    }

    gl_FragColor = vec4(finalColor, texel.a * uOpacity);
  }
`;

export function createPanoramaShaderMaterial(texture: THREE.Texture): THREE.ShaderMaterial {
  const uniforms: PanoramaShaderUniforms = {
    uMap: { value: texture },
    uOpacity: { value: 0 },
    uEraMix: { value: 0 },
    uTime: { value: 0 },
    uFlashlight: { value: 0 },
    uPointerUv: { value: new THREE.Vector2(0.5, 0.5) },
    uRippleUv: { value: new THREE.Vector2(0.5, 0.5) },
    uRippleAge: { value: 10 },
    uAspect: { value: 1.77 },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  });
}
