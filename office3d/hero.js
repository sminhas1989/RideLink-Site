// Saad's own rigged model, moved by real game animation (Quaternius Universal
// Animation Library, CC0) that office/bake-moves.js fitted to this skeleton.
// Extra turns are around the body's own axes: x forward and back, y twist, z sideways.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeHunter } from './hunter.js';

const COAT_SIDE = ['Bone_039', 'Bone_038', 'Bone_037', 'Bone_036', 'Bone_035', 'Bone_034'];
const COAT_BACK = ['Bone_045', 'Bone_044', 'Bone_043', 'Bone_042', 'Bone_041', 'Bone_040'];
// How far each finger joint closes at a run. The model has bones for only three
// fingers and the outer joints carry their neighbors, so those stay as they are.
const CURL = { middle: [0.45, 0.35, 0], pinky: [0.45, 0.35, 0], thumb: [0, 0, 0] };
const file = (name) => new URL(name, import.meta.url).href;
const between = (v, low, high) => Math.max(0, Math.min(1, (v - low) / (high - low)));
const within = (v, most) => Math.max(-most, Math.min(most, v));

export function makeHero() {
  const hero = { group: new THREE.Group(), animate() {} };
  Promise.all([new GLTFLoader().loadAsync(file('./hero.glb?v=6')), fetch(file('./hero-moves.json?v=6')).then((r) => r.json())]).then(([{ scene }, moves]) => {
    scene.updateMatrixWorld(true);
    const bones = {}, turn = new THREE.Quaternion(), angles = new THREE.Euler();
    scene.traverse((o) => {
      if (o.isBone) { const above = o.parent.getWorldQuaternion(new THREE.Quaternion()); bones[o.name] = { o, rest: o.quaternion.clone(), above, back: above.clone().invert() }; }
      if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material.envMapIntensity = 1.3; o.material.color.setScalar(1.5); o.material.emissiveIntensity = 0.9; }
    });
    // Turn a bone from its resting pose, or on top of what the animation is doing
    const add = (name, x, y, z) => { const b = bones[name]; b.o.quaternion.premultiply(b.above).premultiply(turn.setFromEuler(angles.set(x, y, z))).premultiply(b.back); };
    const bend = (name, x, y, z) => { bones[name].o.quaternion.copy(bones[name].rest); add(name, x, y, z); };
    const pelvis = bones.pelvis.o, standing = pelvis.position.clone();
    // Centered on the hips, so leaning and turning pivot through the body
    const tilt = new THREE.Group(); scene.position.z = -0.1; tilt.add(scene); hero.group.add(tilt);

    // Fingers close around the line they already bend along
    const place = (name) => bones[name].o.getWorldPosition(new THREE.Vector3()), fingers = [];
    for (const side of ['l', 'r']) {
      const knuckle = place(`middle_01_${side}`), along = knuckle.clone().sub(place(`hand_${side}`)), tip = place(`middle_03_${side}`).sub(knuckle);
      const fold = along.cross(tip).normalize();
      for (const [finger, joints] of Object.entries(CURL)) joints.forEach((amount, i) => fingers.push({ bone: bones[`${finger}_0${i + 1}_${side}`], fold, amount }));
    }
    const grip = (tight) => fingers.forEach(({ bone: b, fold, amount }) => b.o.quaternion.copy(b.rest).premultiply(b.above).premultiply(turn.setFromAxisAngle(fold, amount * tight)).premultiply(b.back));

    // Every clip is a list of bone turns, 30 a second
    const clips = {};
    for (const [name, c] of Object.entries(moves.clips)) clips[name] = { ...c, turns: new Int16Array(Uint8Array.from(atob(c.turns), (v) => v.charCodeAt(0)).buffer), stride: c.speed * c.length };
    const { idle, walk, jog, sprint } = clips, playing = [idle, walk, jog, sprint].map((clip) => ({ clip, share: 0, frame: 0, part: 0 }));
    const one = new THREE.Quaternion(), two = new THREE.Quaternion(), mix = new THREE.Quaternion(), shift = [0, 0, 0];
    const read = (clip, bone, frame, out) => out.fromArray(clip.turns, (bone * (clip.frames + 1) + frame) * 4).normalize();

    let phase = 0, rest = 0, pace = 0, before = 0, wind = 0, lean = 0, push = 0;
    hero.animate = (dt, speed, t, turning = 0) => {
      pace += (speed - pace) * Math.min(1, dt * 14);
      const moving = between(pace, 0.05, 0.9), toJog = between(pace, walk.speed, 4.8), toSprint = between(pace, 4.8, 6.8);
      const shares = [1 - moving, moving * (1 - toJog), moving * toJog * (1 - toSprint), moving * toSprint];
      // One step cycle covers exactly as much floor as the feet do, so they never slide
      const stride = walk.stride * (1 - toJog) + (jog.stride * (1 - toSprint) + sprint.stride * toSprint) * toJog;
      phase = (phase + (pace / stride) * dt) % 1;
      rest = (rest + dt / idle.length) % 1;
      playing.forEach((p, i) => {
        const at = (i ? (phase + p.clip.step) % 1 : rest) * p.clip.frames;
        p.share = shares[i]; p.frame = Math.min(p.clip.frames - 1, Math.floor(at)); p.part = at - p.frame;
      });
      const active = playing.filter((p) => p.share > 0.001);
      moves.bones.forEach((name, i) => {
        let total = 0;
        for (const p of active) {
          read(p.clip, i, p.frame, one).slerp(read(p.clip, i, p.frame + 1, two), p.part);
          total += p.share;
          if (p === active[0]) mix.copy(one); else mix.slerp(one, p.share / total);
        }
        bones[name].o.quaternion.copy(mix);
      });
      for (let k = 0; k < 3; k++) shift[k] = active.reduce((sum, p) => sum + p.share * (p.clip.move[p.frame * 3 + k] * (1 - p.part) + p.clip.move[(p.frame + 1) * 3 + k] * p.part), 0);
      pelvis.position.set(standing.x + shift[0], standing.y + shift[1], standing.z + shift[2]);

      // Lean into turns, forward when setting off and back when braking
      const surge = dt > 0 ? (pace - before) / dt : 0; before = pace;
      push += (within(surge * 0.012, 0.14) - push) * Math.min(1, dt * 7);
      lean += (within(-turning * pace * 0.018, 0.24) - lean) * Math.min(1, dt * 8);
      tilt.rotation.set(push, 0, lean);
      add('head', -push * 0.6, Math.sin(t * 0.55) * 0.12 * (1 - moving) + within(turning * 0.09, 0.4), -lean * 0.6);
      // Keep the sleeves clear of the coat
      add('upperarm_l', 0, 0, 0.13 - moving * 0.04); add('upperarm_r', 0, 0, moving * 0.04 - 0.13);

      grip(0.25 + 0.75 * between(pace, 1, 4));

      // The coat trails, lifts with each step and swings wide in turns
      wind += (Math.min(1, pace / 7) - wind) * Math.min(1, dt * 3.5);
      const beat = Math.sin(phase * Math.PI * 4) * wind * 0.02;
      const flap = (i, late) => Math.sin(t * (1.5 + wind * 8) - i * 0.85 + late) * (0.012 + wind * 0.03) * (i / 3);
      COAT_BACK.forEach((name, i) => bend(name, wind * 0.03 + beat + flap(i, 0), 0, flap(i, 2) * 0.6 + lean * 0.22));
      COAT_SIDE.forEach((name, i) => bend(name, wind * 0.03 + beat + flap(i, 1), 0, wind * 0.02 + flap(i, 3) * 0.6 + lean * 0.22));
    };
  }).catch((error) => {
    // Without the model, wear the hand-built version of the same outfit.
    console.warn('[office] rider model', error);
    const spare = makeHunter();
    hero.group.add(spare.group); hero.animate = spare.animate;
  });
  return hero;
}
