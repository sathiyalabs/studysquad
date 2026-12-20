import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { GraphicsTier } from '@/components/world/LibraryWorld';

/**
 * The library's camera look: ambient occlusion so furniture sits on the floor, a soft bloom on
 * lamps and windows, and a gentle warm grade with a vignette. Runs only on Smooth and 4K Studio,
 * and backs off by itself when frames get slow, so low-end machines keep their frame rate.
 */
const GradeShader = {
  name: 'StudySquadGrade',
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    vignette: { value: 0.32 },
    warmth: { value: 0.035 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float vignette;
    uniform float warmth;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      // Warm the mids a touch and keep the shadows faintly cool, like late-afternoon light.
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      vec3 warm = c.rgb * vec3(1.0 + warmth, 1.0 + warmth * 0.35, 1.0 - warmth * 0.6);
      vec3 cool = c.rgb * vec3(0.985, 1.0, 1.03);
      c.rgb = mix(cool, warm, smoothstep(0.04, 0.5, l));
      // Soft elliptical vignette that frames the room without crushing the corners.
      vec2 d = (vUv - 0.5) * vec2(1.15, 1.0);
      c.rgb *= mix(1.0, smoothstep(0.92, 0.25, length(d)), vignette);
      gl_FragColor = c;
    }
  `,
};

export interface PostFx {
  render(dtMs: number): void;
  setSize(width: number, height: number): void;
  setTier(tier: GraphicsTier): void;
  dispose(): void;
}

export function createPostFx(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  tier: GraphicsTier,
  options: { watchdog?: boolean } = {}
): PostFx | null {
  const watchdog = options.watchdog ?? true;
  // Review switch: ?fx=noao,nobloom,nograde turns single passes off to compare.
  let fxOff = '';
  try {
    fxOff = new URLSearchParams(window.location.search).get('fx') ?? '';
  } catch {
    fxOff = '';
  }
  const gl = renderer.getContext();
  const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  if (!isWebGL2) return null;

  const size = renderer.getSize(new THREE.Vector2());
  const pr = renderer.getPixelRatio();
  const target = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(pr);
  composer.setSize(size.x, size.y);

  composer.addPass(new RenderPass(scene, camera));

  const ao = new GTAOPass(scene, camera, size.x, size.y);
  ao.output = GTAOPass.OUTPUT.Default;
  ao.blendIntensity = 0.9;
  ao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: 12 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  composer.addPass(ao);

  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.16, 0.35, 2.4);
  composer.addPass(bloom);

  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  // Frame-time watchdog: if the last ~2 seconds average under 40 fps, drop AO, then bloom.
  let slowMs = 0;
  let degraded = 0;
  let manualTier: GraphicsTier = tier;

  function applyTier(t: GraphicsTier) {
    manualTier = t;
    ao.enabled = degraded < 1 && !fxOff.includes('noao');
    ao.updateGtaoMaterial({ samples: t === '4k-studio' ? 16 : 10 });
    bloom.enabled = degraded < 2 && !fxOff.includes('nobloom');
    grade.enabled = !fxOff.includes('nograde');
    bloom.strength = t === '4k-studio' ? 0.2 : 0.16;
  }
  applyTier(tier);

  return {
    render(dtMs: number) {
      if (watchdog && dtMs > 0 && dtMs < 1000) {
        slowMs = dtMs > 25 ? slowMs + dtMs : Math.max(0, slowMs - dtMs * 0.5);
        if (slowMs > 2000 && degraded < 2) {
          degraded += 1;
          slowMs = 0;
          applyTier(manualTier);
        }
      }
      composer.render();
    },
    setSize(width: number, height: number) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(width, height);
      ao.setSize(width, height);
    },
    setTier(t: GraphicsTier) {
      if (t !== manualTier) {
        degraded = 0;
        applyTier(t);
      }
    },
    dispose() {
      ao.dispose();
      bloom.dispose();
      composer.dispose();
      target.dispose();
    },
  };
}
