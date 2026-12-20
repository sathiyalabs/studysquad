'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  applyWardrobeToHumanoid,
  createHumanoidInstance,
  disposeObject3D,
  updateHumanoidAnimation,
  type HumanoidInstance,
} from '@/lib/three/humanoid-loader';
import { getAvatarAppearanceKey } from '@/config/wardrobe.config';
import type { AvatarConfig, AvatarGender } from '@/lib/types';

interface AvatarPreview3DProps {
  config: AvatarConfig;
  accentHex?: string;
}

export function AvatarPreview3D({
  config,
  accentHex = '#3B82F6',
}: AvatarPreview3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instRef = useRef<HumanoidInstance | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const pedestalRingRef = useRef<THREE.Mesh | null>(null);
  const loadedGenderRef = useRef<AvatarGender>(config.gender);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const w = el.clientWidth || 240;
    const h = el.clientHeight || 220;
    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugExt
      ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    const isSoftwareWebGL =
      /SwiftShader|llvmpipe|Software/i.test(rendererStr) ||
      (typeof navigator !== 'undefined' && Boolean(navigator.webdriver));

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareWebGL ? 1.0 : 1.5));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareWebGL;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 20);
    camera.position.set(0, 0.98, 3.75);
    camera.lookAt(0, 0.88, 0);

    const hemi = new THREE.HemisphereLight(0xfff5e4, 0x5c4738, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d4, 2.0);
    keyLight.position.set(2.2, 3.6, 2.8);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(new THREE.Color(accentHex), 1.4, 8);
    rimLight.position.set(-1.8, 1.9, -1.5);
    scene.add(rimLight);

    // Subtle sunlit travertine plinth beneath full-body scholar
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.68, 0.045, 36),
      new THREE.MeshStandardMaterial({
        color: 0xd8cec0,
        roughness: 0.72,
        metalness: 0.08,
      })
    );
    pedestal.position.y = -0.022;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.64, 0.011, 10, 40),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(accentHex),
        transparent: true,
        opacity: 0.75,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.005;
    scene.add(ring);
    pedestalRingRef.current = ring;

    let cancelled = false;
    createHumanoidInstance(config)
      .then((inst) => {
        if (cancelled) {
          disposeObject3D(inst.root);
          return;
        }
        scene.add(inst.root);
        instRef.current = inst;
      })
      .catch(() => undefined);

    const onResize = () => {
      if (!el) return;
      const rw = el.clientWidth || 240;
      const rh = el.clientHeight || 220;
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let last = performance.now();
    const start = last;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = (now - start) / 1000;
      if (instRef.current) {
        instRef.current.root.rotation.y = Math.sin(t * 0.8) * 0.35;
        updateHumanoidAnimation(instRef.current, 'idle', dt, t, false);
      }
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      disposeObject3D(scene);
      envRT.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap rigged GLB only on Gender change; apply modular hair/shirt/blazer/pants/shoes live cleanly
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (instRef.current && loadedGenderRef.current === config.gender) {
      if (instRef.current.appliedAppearanceKey !== getAvatarAppearanceKey(config)) {
        applyWardrobeToHumanoid(instRef.current, config);
      }
      return;
    }

    let cancelled = false;
    loadedGenderRef.current = config.gender;
    createHumanoidInstance(config)
      .then((nextInst) => {
        if (cancelled) {
          disposeObject3D(nextInst.root);
          return;
        }
        if (instRef.current) {
          scene.remove(instRef.current.root);
          disposeObject3D(instRef.current.root);
        }
        scene.add(nextInst.root);
        instRef.current = nextInst;
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [config]);

  useEffect(() => {
    if (pedestalRingRef.current) {
      (pedestalRingRef.current.material as THREE.MeshBasicMaterial).color.set(
        accentHex
      );
    }
  }, [accentHex]);

  return (
    <div
      ref={containerRef}
      data-testid="avatar-preview-3d"
      className="h-72 w-full overflow-hidden rounded-xl border border-[#d5d9e2] bg-[radial-gradient(ellipse_at_50%_85%,#fbefd5_0%,#eef0f5_55%,#e1e5ee_100%)]"
    />
  );
}
