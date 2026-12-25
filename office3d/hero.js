// Saad's own rigged model, walking. Every bone turns around the body's own
// axes (x: forward and back, y: twist, z: sideways) from its resting pose.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeHunter } from './hunter.js';

const COAT_SIDE = ['Bone_039', 'Bone_038', 'Bone_037', 'Bone_036', 'Bone_035', 'Bone_034'];
const COAT_BACK = ['Bone_045', 'Bone_044', 'Bone_043', 'Bone_042', 'Bone_041', 'Bone_040'];

export function makeHero() {
  const hero = { group: new THREE.Group(), animate() {} };
  new GLTFLoader().loadAsync(new URL('./hero.glb', import.meta.url).href).then(({ scene }) => {
    scene.updateMatrixWorld(true);
    const bones = {}, turn = new THREE.Quaternion(), angles = new THREE.Euler();
    scene.traverse((o) => {
      if (o.isBone) { const above = o.parent.getWorldQuaternion(new THREE.Quaternion()); bones[o.name] = { o, rest: o.quaternion.clone(), above, back: above.clone().invert() }; }
      if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material.envMapIntensity = 1.3; o.material.color.setScalar(1.5); o.material.emissiveIntensity = 0.9; }
    });
    const bend = (name, x, y = 0, z = 0) => { const b = bones[name]; b.o.quaternion.copy(b.back).multiply(turn.setFromEuler(angles.set(x, y, z))).multiply(b.above).multiply(b.rest); };
    const pelvis = bones.pelvis.o, standing = pelvis.position.clone(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(bones.pelvis.back);
    scene.position.z = -0.1;
    hero.group.add(scene);

    let phase = 0, gait = 0, wind = 0;
    hero.animate = (dt, speed, t) => {
      gait += (Math.min(1, speed / 3) - gait) * Math.min(1, dt * 10);
      wind += (Math.min(1, speed / 5.5) - wind) * Math.min(1, dt * 4);
      phase += dt * (3.4 + speed * 1.45);
      const s = Math.sin(phase), c = Math.cos(phase), run = Math.max(0, Math.min(1, (speed - 3.4) / 2.4)), stride = gait * (0.46 + run * 0.32), breath = Math.sin(t * 1.7);
      for (const [side, k] of [['l', 1], ['r', -1]]) {
        const swing = k * s, lift = Math.max(0, k * c);
        bend(`thigh_${side}`, -swing * stride - 0.05 * gait, 0, -k * 0.05 * gait);
        bend(`calf_${side}`, gait * (0.14 + lift * (0.75 + run * 0.6)));
        bend(`foot_${side}`, gait * (swing * 0.2 - 0.1 + lift * 0.16));
        bend(`upperarm_${side}`, swing * stride * 0.8, 0, -k * (0.26 - gait * 0.04) + k * breath * 0.008);
        bend(`lowerarm_${side}`, -0.14 - gait * (0.24 + run * 0.85), 0, -k * 0.1);
      }
      bend('spine_01', gait * (0.03 + run * 0.09), s * 0.05 * gait);
      bend('spine_02', gait * run * 0.06 + breath * 0.008, s * 0.05 * gait);
      bend('head', -gait * run * 0.1, Math.sin(t * 0.55) * 0.14 * (1 - gait), 0);
      pelvis.position.copy(standing).addScaledVector(up, Math.abs(c) * 0.03 * gait - 0.03 * gait - run * 0.02);
      // The coat trails and flutters
      const flap = (i, shift) => Math.sin(t * (1.5 + wind * 7) - i * 0.8 + shift) * (0.012 + wind * 0.035) * (i / 3);
      COAT_BACK.forEach((name, i) => bend(name, wind * 0.085 + flap(i, 0), 0, flap(i, 2) * 0.6));
      COAT_SIDE.forEach((name, i) => bend(name, wind * 0.07 + flap(i, 1), 0, wind * 0.02 + flap(i, 3) * 0.6));
    };
  }).catch((error) => {
    // Without the model, wear the hand-built version of the same outfit.
    console.warn('[office] rider model', error);
    const spare = makeHunter();
    hero.group.add(spare.group); hero.animate = spare.animate;
  });
  return hero;
}
