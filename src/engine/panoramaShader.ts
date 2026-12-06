import * as THREE from 'three';

export interface PanoramaShaderUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uMap: THREE.IUniform<THREE.Texture>;
  uOpacity: THREE.IUniform<number>;
  uEraMix: THREE.IUniform<number>;
  uTime: THREE.IUniform<number>;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Custom GLSL fragment shader for 360° panoramas.
 * Samples sRGB texture pixels directly (uMap with NoColorSpace) so Daylight mode
 * (uEraMix = 0.0) reproduces the original photograph pixel-for-pixel without
 * gamma darkening, while Lanterns mode (uEraMix = 1.0) shifts into twilight.
 */
const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uEraMix;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec4 texel = texture2D(uMap, vUv);
    vec3 originalSrgb = texel.rgb;

    float mixAmt = clamp(uEraMix, 0.0, 1.0);
    if (mixAmt <= 0.001) {
      gl_FragColor = vec4(originalSrgb, texel.a * uOpacity);
      return;
    }

    // Perform lighting adjustments in approximate linear space, then convert back to sRGB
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

    float ripple = sin(vUv.x * 95.0 + uTime * 1.4) * cos(vUv.y * 60.0 - uTime * 0.9);
    eraLinear += vec3(0.06, 0.04, 0.018) * waterMask * max(0.0, ripple) * smoothstep(0.08, 0.45, luma);

    vec3 eraSrgb = pow(max(eraLinear, vec3(0.0)), vec3(1.0 / 2.2));
    vec3 finalColor = mix(originalSrgb, eraSrgb, mixAmt);
    gl_FragColor = vec4(finalColor, texel.a * uOpacity);
  }
`;

export function createPanoramaShaderMaterial(texture: THREE.Texture): THREE.ShaderMaterial {
  const uniforms: PanoramaShaderUniforms = {
    uMap: { value: texture },
    uOpacity: { value: 0 },
    uEraMix: { value: 0 },
    uTime: { value: 0 },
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
