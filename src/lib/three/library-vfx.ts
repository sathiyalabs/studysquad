import * as THREE from 'three';

/**
 * Custom GLSL soft Gaussian warm lamp halo shader (zero hard edges, zero glare, AdditiveBlending).
 */
export function createLampHaloShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#FFBE6B') },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float dist = length(vUv - vec2(0.5)) * 2.0;
        float glow = exp(-dist * dist * 4.2) * (1.0 - smoothstep(0.65, 1.0, dist));
        float breath = 0.94 + 0.06 * sin(uTime * 1.4);
        gl_FragColor = vec4(uColor, glow * 0.16 * breath);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Custom GLSL sunlit bokeh dust motes Points material (<= 75 sprites, zero textures, gentle sinusoidal sway).
 */
export function createDustMotesShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#F8DFAC') },
      uPixelRatio: { value: 1 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uPixelRatio;
      attribute float aPhase;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * 0.55 + aPhase) * 0.18;
        p.x += cos(uTime * 0.38 + aPhase * 1.3) * 0.12;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float distFade = clamp(1.0 - (-mv.z / 28.0), 0.15, 1.0);
        vAlpha = (0.14 + 0.08 * sin(uTime * 1.2 + aPhase)) * distFade;
        gl_PointSize = clamp((24.0 * uPixelRatio) / max(1.2, -mv.z), 2.0, 9.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.08, d);
        gl_FragColor = vec4(uColor, soft * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Wineglass-smooth GLSL Champagne-Gold seat ring pulse on hovered free chair.
 */
export function createSeatBeaconShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#D4AF6E') },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float r = length(vUv - vec2(0.5)) * 2.0;
        if (r > 1.0) discard;
        float ring = smoothstep(0.52, 0.72, r) * (1.0 - smoothstep(0.76, 0.96, r));
        float ripple = smoothstep(0.2, 0.95, fract(r - uTime * 0.65));
        float pulse = 0.72 + 0.28 * sin(uTime * 3.8);
        float alpha = (ring * 0.85 + (1.0 - r) * 0.14 * ripple) * pulse;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
