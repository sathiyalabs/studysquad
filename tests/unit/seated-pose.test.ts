import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  applySeatedLegPose,
  updateHumanoidAnimation,
  type HumanoidInstance,
} from '@/lib/three/humanoid-loader';
import { ALL_LIBRARY_SEATS, ALL_LIBRARY_TABLES } from '@/lib/three/library-architecture';

// A minimal leg rig laid out like the ReadyPlayerMe models: each UpLeg is turned
// half a circle about Z so its children hang down along the bone's +Y axis.
function buildLegRig() {
  const root = new THREE.Group();
  const hips = new THREE.Bone();
  hips.name = 'Hips';
  hips.position.set(0, 0.95, 0);
  root.add(hips);

  const side = (sign: number) => {
    const upLeg = new THREE.Bone();
    upLeg.position.set(0.09 * sign, -0.05, 0);
    upLeg.rotation.set(0, 0, Math.PI);
    const leg = new THREE.Bone();
    leg.position.set(0, 0.43, 0);
    const foot = new THREE.Bone();
    foot.position.set(0, 0.42, 0);
    hips.add(upLeg);
    upLeg.add(leg);
    leg.add(foot);
    return { upLeg, leg, foot };
  };
  const left = side(1);
  const right = side(-1);
  root.updateMatrixWorld(true);
  return { root, hips, left, right };
}

const world = (obj: THREE.Object3D) => obj.getWorldPosition(new THREE.Vector3());

describe('seated avatar leg pose', () => {
  it('bends the thighs forward and the shins down toward the floor', () => {
    const rig = buildLegRig();
    applySeatedLegPose(
      { leftUpLeg: rig.left.upLeg, rightUpLeg: rig.right.upLeg, leftLeg: rig.left.leg, rightLeg: rig.right.leg },
      1
    );
    rig.root.updateMatrixWorld(true);

    for (const side of [rig.left, rig.right]) {
      const hip = world(side.upLeg);
      const knee = world(side.leg);
      const ankle = world(side.foot);
      expect(knee.z - hip.z).toBeGreaterThan(0.3); // thigh points forward
      expect(knee.y - ankle.y).toBeGreaterThan(0.3); // shin hangs down, not up into the table
      expect(Math.abs(ankle.z - knee.z)).toBeLessThan(0.15);
    }
  });

  it('holds the seated pose while the idle clip keeps keying the leg bones', () => {
    const rig = buildLegRig();
    const restTracks = [rig.left.upLeg, rig.right.upLeg, rig.left.leg, rig.right.leg].map((bone, index) => {
      bone.name = ['LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'][index]!;
      // Like the real idle clips, the legs sway a little, so the mixer rewrites them each frame.
      const sway = bone.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.03));
      return new THREE.QuaternionKeyframeTrack(
        `${bone.name}.quaternion`,
        [0, 0.5, 1],
        [...bone.quaternion.toArray(), ...sway.toArray(), ...bone.quaternion.toArray()]
      );
    });
    const mixer = new THREE.AnimationMixer(rig.root);
    const idle = mixer.clipAction(new THREE.AnimationClip('idle', 1, restTracks));
    idle.play();

    const modelGroup = new THREE.Group();
    const inst = {
      root: rig.root,
      modelGroup,
      mixer,
      actions: { idle },
      activeActionName: 'idle',
      bones: {
        hips: rig.hips,
        leftUpLeg: rig.left.upLeg,
        rightUpLeg: rig.right.upLeg,
        leftLeg: rig.left.leg,
        rightLeg: rig.right.leg,
      },
      baseHipsY: 0.95,
      seatedDropY: 0.34,
      seatedBlend: 0,
      speakingHalo: new THREE.Mesh(new THREE.RingGeometry(0.1, 0.2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 })),
      perfumeMist: new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ transparent: true, opacity: 0 })),
      perfumeMistUntil: 0,
      proceduralSpineOffset: { x: 0, z: 0 },
    } as unknown as HumanoidInstance;

    for (let frame = 0; frame < 120; frame++) {
      updateHumanoidAnimation(inst, 'seated', 1 / 60, frame / 60, false);
    }
    rig.root.updateMatrixWorld(true);

    const hip = world(rig.left.upLeg);
    const knee = world(rig.left.leg);
    const ankle = world(rig.left.foot);
    expect(knee.z - hip.z).toBeGreaterThan(0.3);
    expect(knee.y - ankle.y).toBeGreaterThan(0.3);
    expect(modelGroup.position.y).toBeCloseTo(-0.34, 2);

    // Standing up releases the pose back to the clip.
    for (let frame = 120; frame < 360; frame++) {
      updateHumanoidAnimation(inst, 'idle', 1 / 60, frame / 60, false);
    }
    rig.root.updateMatrixWorld(true);
    expect(Math.abs(world(rig.left.leg).z - world(rig.left.upLeg).z)).toBeLessThan(0.05);
    expect(modelGroup.position.y).toBeCloseTo(0, 3);
  });

  it('leaves room between each chair and the table edge for a seated torso', () => {
    // A seated adult's chest reaches about 0.2 m in front of the hips at table-top height.
    // With chairs 0.15 m from the edge the bodies passed through the table top.
    const tables = new Map(ALL_LIBRARY_TABLES.map((table) => [table.id, table]));
    for (const seat of ALL_LIBRARY_SEATS) {
      const table = tables.get(seat.tableId)!;
      const gap = Math.abs(seat.seatZ - table.z) - table.depth / 2;
      expect(gap).toBeGreaterThanOrEqual(0.22);
    }
  });
});
