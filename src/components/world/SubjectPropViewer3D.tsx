'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { disposeObject3D } from '@/lib/three/humanoid-loader';
import { buildSubjectPropCluster } from '@/lib/three/pbr-textures';

const SUBJECT_TABS = [
  { code: '26CSE1002J', label: 'Programming' },
  { code: '26MAB1001T', label: 'Maths' },
  { code: '26CYB1002J', label: 'Chemistry' },
  { code: '26BTB1001T', label: 'Biology' },
  { code: '26LCA1003J', label: 'Languages' },
];

export function SubjectPropViewer3D() {
  const [selectedCode, setSelectedCode] = useState('26CSE1002J');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const propRootRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }

    const w = el.clientWidth || 380;
    const h = el.clientHeight || 190;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.15);
    scene.add(hemi);

    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 20);
    camera.position.set(0, 0.72, 1.35);
    camera.lookAt(0, 0.1, 0);

    const key = new THREE.DirectionalLight(0xfff4d6, 1.6);
    key.position.set(1.8, 2.5, 2.2);
    scene.add(key);

    const rim = new THREE.PointLight(0x38bdf8, 1.2, 6);
    rim.position.set(-1.4, 0.9, -1.2);
    scene.add(rim);

    const root = new THREE.Group();
    const cluster = buildSubjectPropCluster(selectedCode, renderer.capabilities.getMaxAnisotropy());
    root.add(cluster);
    scene.add(root);
    propRootRef.current = root;

    let raf = 0;
    const tick = (now: number) => {
      root.rotation.y = now * 0.00075;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      disposeObject3D(scene);
      renderer.dispose();
    };
  }, [selectedCode]);

  return (
    <div
      data-testid="subject-prop-viewer"
      className="rounded-2xl border border-white/12 bg-black/45 p-3"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
          3D Subject Artifact Inspector
        </span>
        <div className="flex flex-wrap gap-1">
          {SUBJECT_TABS.map((t) => (
            <button
              key={t.code}
              type="button"
              onClick={() => setSelectedCode(t.code)}
              className={`rounded-lg border px-2 py-0.5 font-mono text-[10px] transition ${
                selectedCode === t.code
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'border-white/10 bg-white/5 text-white/60 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={containerRef}
        className="h-44 w-full overflow-hidden rounded-xl border border-white/10 bg-black/40"
      />
    </div>
  );
}
