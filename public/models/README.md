# StudySquad 3D Humanoid Models (`public/models/`)

This directory holds the rigged `.glb` humanoid characters loaded by `src/lib/three/humanoid-loader.ts` using `GLTFLoader`, `DRACOLoader`, `SkeletonUtils.clone()`, and `THREE.AnimationMixer`.

## Files
- `male-scholar.glb` — Rigged Male humanoid (`Idle`, `Walk`, `Run` / `Jog` skeletal clips + procedural bone overrides for `ClimbStairs`, `SeatedStudy`, and `Emotes`).
- `female-scholar.glb` — Rigged Female humanoid (with skeletal clips + bone-driven `Idle`, `Walk`, `Jog`, `ClimbStairs`, `SeatedStudy`, and `Emotes`).

## Drop-In Blender / Mixamo Upgrade
To replace either character with your own custom Blender or Mixamo export:
1. Export your rigged humanoid character in `.glb` format (Y-up, meters scale, ~1.7m tall, standard humanoid skeleton).
2. Name the file `male-scholar.glb` or `female-scholar.glb` and place it directly in `public/models/`.
3. No code changes are required — `humanoid-loader.ts` automatically normalizes scale to `1.72m`, attaches PBR shadows, clones the skeleton cleanly per player, and blends clips via `crossFadeTo`.
