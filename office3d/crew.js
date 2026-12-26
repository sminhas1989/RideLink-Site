// The agents at night: ivory and gold war machines with red cores, each a
// different kind. Origin on the floor behind the desk, facing +z. The desk's
// edge starts at z = 0.47 and its top is 0.79 high.
import * as THREE from 'three';
import { Part, cord, flow, materials, rod, surface } from './forge.js';

const ease = (dt, rate) => Math.min(1, dt * rate);
const mirrored = (half) => [...half, ...half.slice(1, -1).reverse().map(([x, y, c]) => [-x, y, c])];
const PAULDRON = [[-0.15, -0.1], [-0.17, 0.05], [-0.08, 0.16, 1], [0.06, 0.18], [0.2, 0.3], [0.17, 0.1], [0.15, -0.06, 1], [0.06, -0.12], [-0.02, -0.26]];
const FEATHER = [[-0.035, 0], [0.035, 0.02], [0.06, 0.4], [0.02, 0.92], [0, 1], [-0.03, 0.6]];

// Every head turns to the visitor and every core beats faster while its owner talks.
function alive(p, extra) {
  const seed = Math.random() * 9;
  let look = 0;
  p.animate = (dt, t, state) => {
    look += ((state.playerAngle ?? 0) - look) * ease(dt, 4);
    const k = t + seed, idle = state.playerAngle === null && !state.talking;
    p.beats?.forEach((o) => o.scale.setScalar(1 + (state.talking ? 0.28 * Math.max(0, Math.sin(k * 13)) : 0.07 * Math.sin(k * 2))));
    extra(k, state, look, idle);
  };
  return p;
}
function pulse(parent, x, y, z, r) {
  const o = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), materials().core);
  const holder = new THREE.Group(); holder.position.set(x, y, z); holder.add(o); o.geometry.scale(0.8, 1.3, 0.7); parent.add(holder);
  return holder;
}
function halo(parent, y, r) {
  const g = new THREE.Group(); g.position.y = y; g.rotation.x = 0.3; parent.add(g);
  for (const [radius, tube] of [[r, 0.006], [r * 1.07, 0.003]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 6, 56), materials().halo); m.rotation.x = Math.PI / 2; g.add(m); }
  return g;
}

// ---------- Aegis: the tall knight ----------
export function makeAegis({ cape = 'torn', sword = true } = {}) {
  const m = materials(), group = new THREE.Group();
  const hips = new Part(group, 0, 1.06, 0), chest = new Part(hips.group, 0, 0.1, 0), head = new Part(chest.group, 0, 0.55, 0.01);
  // Waist, tabards and skirt blades
  hips.put(m.dark, rod(0.1, 0.12, 0.2), { at: [0, 0.1, 0], size: [1.15, 1, 0.85] });
  for (const back of [0, Math.PI]) {
    hips.armor(mirrored([[0, 0.12], [0.09, 0.08], [0.13, -0.16], [0.075, -0.4], [0.085, -0.62], [0, -0.92]]), 0.05, { at: [0, 0, back ? -0.13 : 0.13], turn: [back ? 0.06 : -0.06, back, 0] });
    hips.armor([[-0.06, 0.08], [0.08, 0.05], [0.17, -0.22], [0.13, -0.5], [0.06, -0.72], [0, -0.42], [-0.08, -0.18]], 0.05, { twin: true, at: [0.15, 0, back ? -0.07 : 0.07], turn: [0, back ? 2.2 : 0.95, 0.1] });
  }
  for (const [y, r] of [[0, 0.07], [-0.5, 0.055]]) hips.put(m.dark, rod(r, r * 0.8, 0.46), { twin: true, at: [0.1, y, 0] });
  hips.armor(mirrored([[0, 0.12], [0.06, 0.02], [0.055, -0.2], [0, -0.44]]), 0.05, { twin: true, at: [0.11, -0.52, 0.06], turn: [0.05, 0.15, 0] });
  hips.put(m.dark, new THREE.ConeGeometry(0.055, 0.26, 5), { twin: true, at: [0.11, -1.02, 0.06], turn: [Math.PI / 2 + 0.25, 0, 0] });
  // Torso: a dark frame under layered plates
  chest.put(m.dark, surface(24, 10, (u, v) => { const r = 0.095 + 0.09 * Math.sin(v * 2.1), a = -u * Math.PI * 2; return [Math.cos(a) * r * 1.25, v * 0.46, Math.sin(a) * r * 0.8]; }));
  for (const back of [0, Math.PI]) {
    chest.armor([[0.012, 0.42], [0.11, 0.47], [0.25, 0.42], [0.24, 0.3], [0.17, 0.2, 1], [0.05, 0.13], [0.012, 0.22]], 0.065, { twin: true, bend: 0.8, at: [0, 0, back ? -0.1 : 0.1], turn: [0, back, 0] });
    chest.armor([[0.01, 0.12], [0.08, 0.1], [0.12, -0.02], [0.05, -0.08], [0.01, -0.03]], 0.03, { twin: true, at: [0, 0.02, back ? -0.1 : 0.1], turn: [0, back, 0] });
  }
  chest.put(m.ember, cord([[0.03, 0.03, 0.13], [0.06, 0.1, 0.145], [0.035, 0.16, 0.15]], 0.005), { twin: true });
  chest.armor([[0, 0], [0.06, 0.02], [0.13, 0.27], [0.03, 0.14]], 0.03, { twin: true, at: [0.06, 0.4, -0.04], turn: [-0.1, 0.5, -0.05] });
  // Helm: a long bladed mask
  head.put(m.dark, rod(0.045, 0.06, 0.16), { at: [0, 0.03, 0] }).put(m.dark, new THREE.SphereGeometry(0.085, 16, 12), { at: [0, 0.1, -0.01], size: [0.85, 1.25, 1.05] });
  head.armor(mirrored([[0, 0.34], [0.03, 0.2], [0.075, 0.13], [0.07, 0.02], [0.035, -0.06], [0, -0.13]]), 0.075, { at: [0, 0.09, 0.06], ridge: [[0, 0.2], [0, -0.06]] });
  head.armor([[0.08, -0.05], [0.1, 0.06], [0.16, 0.24], [0.02, 0.17], [-0.07, 0.1], [-0.06, -0.04]], 0.035, { twin: true, at: [0.07, 0.1, -0.02], turn: [0, 1.35, 0] });
  head.put(m.core, new THREE.BoxGeometry(0.036, 0.008, 0.012), { twin: true, at: [0.036, 0.115, 0.118], turn: [0, 0.75, 0.35] });

  const arm = (side) => {
    const flip = side < 0, root = new Part(chest.group, side * 0.27, 0.36, 0, flip);
    root.put(m.dark, new THREE.SphereGeometry(0.075, 14, 10)).put(m.dark, rod(0.048, 0.04, 0.3));
    for (const [turn, x, z, s] of [[0.35, 0.03, 0.06, 1], [1.57, 0.08, 0, 1.12], [2.8, 0.03, -0.06, 1]]) root.armor(PAULDRON, 0.075, { at: [x, 0.05, z], turn: [0, turn, 0], size: s, bend: 1 });
    root.armor([[-0.05, 0.08], [0.05, 0.08], [0.06, -0.06], [0, -0.14], [-0.05, -0.05]], 0.035, { at: [0.04, -0.17, 0], turn: [0, 1.57, 0] });
    root.bake();
    const joint = new Part(root.group, 0, -0.3, 0, flip);
    joint.put(m.dark, new THREE.SphereGeometry(0.05, 12, 10)).put(m.dark, rod(0.04, 0.032, 0.26)).put(m.ember, cord([[0, -0.05, 0.043], [0.012, -0.14, 0.04], [0, -0.22, 0.036]], 0.005));
    joint.armor([[-0.045, 0.1], [0.02, 0.15], [0.06, 0.02], [0.045, -0.16], [0, -0.23], [-0.045, -0.12]], 0.04, { at: [0.035, -0.08, 0], turn: [0, 1.57, 0] });
    joint.put(m.dark, new THREE.SphereGeometry(0.038, 10, 8), { at: [0, -0.29, 0], size: [0.8, 1.1, 1] });
    for (let i = 0; i < 4; i++) joint.put(m.dark, new THREE.ConeGeometry(0.011, 0.11, 5), { at: [0, -0.36, 0.03 - i * 0.02], turn: [Math.PI, 0, 0] });
    if (sword && flip) {
      for (const back of [0, Math.PI]) joint.armor([[-0.055, 0.1], [0.03, 0.12], [0.06, -0.1], [0.03, -0.8], [-0.02, -1.0], [-0.05, -0.5]], 0.014, { plate: m.silver, at: [0, -0.32, 0], turn: [0, Math.PI / 2 + back, 0], edge: 0.2 });
      joint.put(m.core, cord([[0.012, -0.36, 0], [0.012, -0.7, 0.012], [0.01, -1.15, 0]], 0.008)).put(m.core, cord([[-0.012, -0.36, 0], [-0.012, -0.7, 0.012], [-0.01, -1.15, 0]], 0.008));
    }
    joint.bake();
    root.group.rotation.z = side * 0.16;
    return { root: root.group, joint: joint.group };
  };
  const left = arm(1), right = arm(-1);
  [hips, chest, head].forEach((part) => part.bake());
  // Torn cape strips from the shoulders
  const strips = 7, cloth = cape && flow(chest.group, m[cape], strips * 6 - 1, 12, (u, v, t) => {
    const i = Math.round(u * (strips * 6 - 1)), s = Math.floor(i / 6), k = (i % 6) / 5 - 0.5, side = s / (strips - 1) - 0.5, long = 0.85 + 0.25 * Math.sin(s * 5.1);
    const thin = 1 - v * v * (0.55 + 0.35 * Math.sin(s * 3 + 1)), jag = v === 1 ? Math.sin(i * 9.7) * 0.07 : 0;
    return [side * (0.5 + v * 0.28) + k * 0.13 * thin, 0.42 - v * long - jag, -0.12 - v * 0.2 - Math.abs(side) * -0.06 + v * 0.05 * Math.sin(t * 1.6 + s * 1.3 + v * 4)];
  });
  const ring = halo(head.group, 0.42, 0.17);
  const beats = [pulse(chest.group, 0, 0.23, 0.155, 0.04)];
  return alive({ group, beats, height: 2.42, focus: 1.62 }, (k, { talking }, look, idle) => {
    head.group.rotation.set(idle ? 0.24 : Math.sin(k * 1.7) * 0.03, look, 0);
    chest.group.rotation.y = look * 0.25; chest.group.scale.y = 1 + Math.sin(k * 1.8) * 0.006;
    const type = (side) => (talking ? 0 : Math.max(0, Math.sin(k * 10 + side * 1.6)) * 0.07);
    left.root.rotation.x = talking ? -0.5 + Math.sin(k * 2.7) * 0.16 : -0.52; left.joint.rotation.x = -0.72 - type(1) - (talking ? 0.35 : 0);
    if (sword) { right.root.rotation.x = 0.12; right.joint.rotation.x = -0.2; } else { right.root.rotation.x = -0.52; right.joint.rotation.x = -0.72 - type(-1); }
    ring.rotation.y = k * 0.5; cloth?.(k);
  });
}

// ---------- Bulwark: the siege machine ----------
export function makeBulwark() {
  const m = materials(), group = new THREE.Group();
  const body = new Part(group, 0, 0.95, 0), head = new Part(body.group, 0, 0.62, 0.28);
  const slab = (part, w, h, d, at, turn = [0, 0, 0], twin = true) => {
    // A broad plate with a smaller one riveted on top
    const cut = (k) => [[-w * k, -h * 0.5 * k], [-w * 0.8 * k, h * 0.75 * k], [-w * 0.45 * k, h * k], [w * 0.75 * k, h * 0.9 * k], [w * k, h * 0.3 * k], [w * 0.55 * k, -h * k], [-w * 0.35 * k, -h * 0.8 * k]];
    const flatTop = (k) => [[-w * 0.4 * k, h * 0.45 * k], [w * 0.35 * k, -h * 0.3 * k]];
    part.armor(cut(1), d * 0.7, { at, turn, twin, crisp: true, ridge: flatTop(1) });
    const out = new THREE.Vector3(0, 0, d * 0.38).applyEuler(new THREE.Euler(...turn));
    part.armor(cut(0.62), d * 0.5, { at: [at[0] + out.x, at[1] + out.y, at[2] + out.z], turn, twin, crisp: true, ridge: flatTop(0.62) });
  };
  body.put(m.dark, surface(26, 12, (u, v) => { const a = -u * Math.PI * 2, r = 0.2 + 0.24 * Math.sin(0.35 + v * 2.2); return [Math.cos(a) * r * 1.35, -0.12 + v * 0.95, Math.sin(a) * r * 0.9]; }));
  slab(body, 0.2, 0.2, 0.11, [0.2, 0.44, 0.33], [-0.2, 0.35, 0]); slab(body, 0.16, 0.13, 0.08, [0.15, 0.16, 0.34], [0.15, 0.25, 0.1]);
  slab(body, 0.24, 0.2, 0.13, [0.24, 0.8, 0.05], [-1.0, 0.25, 0]); slab(body, 0.24, 0.26, 0.13, [0.22, 0.52, -0.33], [0.15, 2.8, 0]);
  body.armor(mirrored([[0, 0.17], [0.09, 0.1], [0.07, -0.05], [0, -0.17]]), 0.07, { at: [0, -0.02, 0.27] });
  for (const x of [0.05, 0.1]) body.put(m.ember, cord([[x, 0.12, 0.4], [x * 1.5, 0.3, 0.43], [x, 0.46, 0.43]], 0.007), { twin: true });
  // Legs
  body.put(m.dark, rod(0.13, 0.11, 0.8), { twin: true, at: [0.26, -0.1, 0] });
  slab(body, 0.15, 0.2, 0.1, [0.27, -0.32, 0.11], [0, 0.2, 0]); slab(body, 0.15, 0.17, 0.1, [0.29, -0.7, 0.12], [0, 0.2, 0]);
  body.put(m.dark, new THREE.BoxGeometry(0.28, 0.13, 0.4), { twin: true, at: [0.28, -0.88, 0.05] });
  // Head sunk between the shoulders
  head.put(m.dark, new THREE.BoxGeometry(0.17, 0.17, 0.2)).armor(mirrored([[0, 0.17], [0.1, 0.09], [0.12, -0.02], [0.06, -0.12], [0, -0.09]]), 0.07, { at: [0, 0.03, 0.09] });
  head.put(m.core, new THREE.BoxGeometry(0.06, 0.012, 0.02), { twin: true, at: [0.05, 0.01, 0.145], turn: [0, 0.5, 0.35] });

  const arm = (side) => {
    const flip = side < 0, root = new Part(body.group, side * 0.62, 0.6, 0, flip);
    root.put(m.dark, new THREE.SphereGeometry(0.19, 16, 12)).put(m.dark, rod(0.12, 0.1, 0.4));
    slab(root, 0.24, 0.23, 0.15, [0.07, 0.09, 0.13], [-0.25, 0.4, -0.1], false); slab(root, 0.26, 0.24, 0.15, [0.17, 0.08, -0.01], [0, 1.57, 0], false); slab(root, 0.24, 0.22, 0.13, [0.05, 0.09, -0.15], [0, 2.8, 0], false); slab(root, 0.22, 0.2, 0.11, [0.06, 0.22, 0], [-1.5, 0, 0], false);
    root.bake();
    const joint = new Part(root.group, side * 0.03, -0.4, 0, flip);
    joint.put(m.dark, new THREE.SphereGeometry(0.13, 14, 10)).put(m.dark, rod(0.12, 0.15, 0.42));
    for (const [turn, x, z] of [[0, 0, 0.12], [1.57, 0.13, 0], [Math.PI, 0, -0.12], [-1.57, -0.13, 0]]) joint.armor([[-0.11, 0.05], [-0.06, 0.13], [0.08, 0.1], [0.12, -0.06], [0.11, -0.36], [0.02, -0.43], [-0.11, -0.35]], 0.06, { at: [x, -0.06, z], turn: [0, turn, 0] });
    for (const x of [-0.03, 0.03]) joint.put(m.core, new THREE.BoxGeometry(0.018, 0.2, 0.02), { at: [x + 0.12, -0.2, 0.125], turn: [0, 0.78, 0] });
    joint.put(m.dark, new THREE.BoxGeometry(0.2, 0.15, 0.2), { at: [0, -0.5, 0] });
    for (let i = 0; i < 3; i++) joint.put(m.dark, new THREE.BoxGeometry(0.05, 0.13, 0.08), { at: [-0.065 + i * 0.065, -0.62, 0.05], turn: [-0.3, 0, 0] });
    joint.bake();
    root.group.rotation.z = side * 0.12;
    return { root: root.group, joint: joint.group };
  };
  const arms = [arm(1), arm(-1)];
  body.bake(); head.bake();
  const beats = [pulse(body.group, 0, 0.3, 0.45, 0.075)];
  return alive({ group, beats, height: 2.18, focus: 1.5 }, (k, { talking }, look, idle) => {
    head.group.rotation.set(idle ? 0.25 : 0, look * 0.8, 0);
    body.group.position.y = 0.95 + Math.sin(k * 1.3) * 0.012; body.group.rotation.x = 0.1;
    arms.forEach((a, i) => { const tap = talking ? (i ? Math.sin(k * 3) * 0.12 : 0) : Math.max(0, Math.sin(k * 5 + i * 3)) * 0.05; a.root.rotation.x = -0.3 - tap; a.joint.rotation.x = -0.95 - tap; });
  });
}

// ---------- Ravager: the blade hound ----------
export function makeRavager() {
  const m = materials(), group = new THREE.Group();
  const body = new Part(group, 0, 1.05, -0.05), head = new Part(body.group, 0, 0.12, 0.4), jaw = new Part(head.group, 0, -0.05, 0.02);
  body.put(m.dark, new THREE.SphereGeometry(0.2, 20, 14), { size: [0.95, 0.85, 1.9], turn: [-0.2, 0, 0] });
  // Overlapping back plates and spines
  for (let i = 0; i < 5; i++) {
    const z = 0.26 - i * 0.16, y = 0.17 - Math.abs(i - 1) * 0.03;
    body.armor([[0, 0.13], [0.09, 0.1], [0.24, -0.02], [0.17, -0.13], [0.03, -0.1]], 0.05, { twin: true, at: [0.01, y, z], turn: [-1.25, 0.45, 0], size: 1.1 - i * 0.09 });
    body.armor([[-0.03, 0], [0.05, 0], [-0.05, 0.2 - i * 0.02]], 0.02, { at: [0, y + 0.03, z - 0.03], turn: [0, 1.57, 0] });
  }
  body.put(m.ember, cord([[0.13, 0.02, 0.3], [0.17, 0.0, 0.05], [0.12, 0.0, -0.25]], 0.008), { twin: true });
  // Long beak-like skull
  head.put(m.dark, new THREE.ConeGeometry(0.1, 0.5, 6), { at: [0, 0.02, 0.18], turn: [Math.PI / 2 + 0.2, 0, 0], size: [0.9, 1, 0.8] });
  head.armor([[0.14, 0.02], [0.1, 0.13], [-0.06, 0.15], [-0.3, 0.05, 1], [-0.52, -0.12], [-0.22, -0.03], [-0.02, -0.04]], 0.075, { twin: true, at: [0.045, 0.03, 0.02], turn: [0, 1.45, 0] });
  head.armor(mirrored([[0, 0.16], [0.05, 0.05], [0.055, -0.12], [0, -0.42]]), 0.05, { at: [0, 0.13, 0.1], turn: [-1.25, 0, 0] });
  head.armor([[0, 0], [0.06, 0.02], [0.07, 0.3], [0.01, 0.13]], 0.025, { twin: true, at: [0.05, 0.12, -0.06], turn: [-0.9, 0.2, -0.3] });
  head.put(m.core, new THREE.OctahedronGeometry(0.026), { twin: true, at: [0.092, 0.075, 0.19], size: [0.5, 0.6, 1.9], turn: [0.25, 0.25, 0] }).put(m.core, cord([[0.05, -0.02, 0.12], [0.045, -0.045, 0.3], [0.0, -0.09, 0.42]], 0.008), { twin: true });
  jaw.armor(mirrored([[0, 0.05], [0.05, 0.02], [0.045, -0.14], [0, -0.34]]), 0.04, { plate: m.dark, turn: [-1.75, 0, 0], at: [0, -0.03, 0.05] });

  // Front limbs arch up, then down into long blades resting beside the desk
  const limb = (side) => {
    const flip = side < 0, root = new Part(body.group, side * 0.17, 0.06, 0.2, flip);
    root.put(m.dark, new THREE.SphereGeometry(0.075, 12, 10)).put(m.dark, cord([[0, 0, 0], [0.22, 0.24, 0], [0.42, 0.5, 0]], 0.04));
    root.armor([[-0.06, -0.02], [0.03, -0.07], [0.33, 0.24], [0.53, 0.52], [0.42, 0.56], [0.14, 0.3, 1], [-0.02, 0.12]], 0.05, { at: [0.02, 0.02, 0.03] }).armor([[0.06, -0.02], [-0.03, -0.07], [-0.33, 0.24], [-0.53, 0.52], [-0.42, 0.56], [-0.14, 0.3, 1], [0.02, 0.12]], 0.05, { at: [0.02, 0.02, -0.03], turn: [0, Math.PI, 0] });
    root.bake();
    const blade = new Part(root.group, side * 0.44, 0.52, 0, flip);
    blade.put(m.dark, new THREE.SphereGeometry(0.065, 12, 10)).put(m.dark, rod(0.04, 0.02, 0.8), { turn: [0, 0, 0.16] });
    const edge = [[-0.05, 0.12], [0.06, 0.08], [0.2, -0.35, 1], [0.3, -1.45], [0.06, -0.8, 1], [-0.04, -0.3]];
    blade.armor(edge, 0.045, { at: [0, 0, 0.02] }).armor(edge.map(([x, y, c]) => [-x, y, c]), 0.045, { at: [0, 0, -0.02], turn: [0, Math.PI, 0] });
    blade.put(m.core, cord([[0.0, -0.35, 0.045], [0.06, -0.8, 0.04], [0.2, -1.2, 0.02]], 0.007)).put(m.core, cord([[0.0, -0.35, -0.045], [0.06, -0.8, -0.04], [0.2, -1.2, -0.02]], 0.007));
    blade.bake();
    return { root: root.group, blade: blade.group };
  };
  const limbs = [limb(1), limb(-1)];
  // Hind legs, bent back
  body.put(m.dark, cord([[0.14, -0.02, -0.25], [0.24, -0.3, -0.12], [0.24, -0.62, -0.36], [0.24, -1.02, -0.22]], 0.045, 20), { twin: true });
  body.armor([[-0.1, 0.16], [0.09, 0.14], [0.11, -0.05], [0.02, -0.26], [-0.08, -0.08]], 0.06, { twin: true, at: [0.25, -0.12, -0.2], turn: [0, 1.4, -0.2] }).armor([[-0.05, 0.16], [0.05, 0.1], [0.04, -0.12], [0, -0.26], [-0.05, -0.1]], 0.04, { twin: true, at: [0.26, -0.62, -0.31], turn: [0, 1.3, 0.1] });
  [body, head, jaw].forEach((part) => part.bake());
  const beats = [pulse(body.group, 0, -0.04, 0.36, 0.05)];
  return alive({ group, beats, height: 2.05, focus: 1.3 }, (k, { talking }, look, idle) => {
    body.group.position.y = 1.05 + Math.sin(k * 2) * 0.014;
    head.group.rotation.set(idle ? 0.28 + Math.sin(k * 0.9) * 0.06 : 0.06, look, Math.sin(k * 0.6) * 0.06);
    jaw.group.rotation.x = talking ? 0.1 + 0.24 * Math.max(0, Math.sin(k * 12)) : 0.03;
    limbs.forEach((l, i) => { const s = i ? -1 : 1; l.root.rotation.z = s * Math.sin(k * 1.6 + i * 2) * 0.025; l.blade.rotation.z = s * (-0.12 + (idle ? Math.max(0, Math.sin(k * 3.1 + i * 3)) * 0.05 : 0)); });
  });
}

// ---------- Seraph: the winged one ----------
export function makeSeraph() {
  const m = materials(), group = new THREE.Group(), lift = new THREE.Group(); group.add(lift);
  const chest = new Part(lift, 0, 1.28, 0), head = new Part(chest.group, 0, 0.36, 0.01);
  chest.put(m.dark, surface(20, 10, (u, v) => { const a = -u * Math.PI * 2, r = 0.062 + 0.062 * Math.sin(v * 2.3); return [Math.cos(a) * r * 1.25, -0.04 + v * 0.34, Math.sin(a) * r * 0.85]; }));
  for (const back of [0, Math.PI]) {
    chest.armor([[0.008, 0.28], [0.08, 0.32], [0.165, 0.27], [0.13, 0.16, 1], [0.04, 0.09], [0.008, 0.16]], 0.05, { twin: true, bend: 1, at: [0, 0, back ? -0.065 : 0.065], turn: [0, back, 0] });
    chest.armor(mirrored([[0, 0.12], [0.05, 0.06], [0.075, -0.1], [0.05, -0.34], [0, -0.62]]), 0.04, { at: [0, -0.07, back ? -0.06 : 0.07], turn: [back ? 0.1 : -0.1, back, 0] });
  }
  chest.armor([[-0.04, 0.05], [0.05, 0.04], [0.1, -0.2], [0.03, -0.5], [-0.04, -0.2]], 0.035, { twin: true, at: [0.085, -0.07, 0], turn: [0, 1.4, 0.12] });
  // Legs trail into points while hovering
  chest.put(m.dark, rod(0.05, 0.03, 0.42), { twin: true, at: [0.06, -0.08, 0], turn: [0.12, 0, 0] }).put(m.dark, rod(0.036, 0.008, 0.52), { twin: true, at: [0.06, -0.48, -0.05], turn: [0.3, 0, 0] });
  chest.armor([[-0.03, 0.1], [0.03, 0.1], [0.04, -0.05], [0, -0.36], [-0.035, -0.05]], 0.035, { twin: true, at: [0.065, -0.52, -0.015], turn: [0.28, 0.15, 0] });
  head.put(m.dark, rod(0.026, 0.035, 0.1), { at: [0, 0.03, 0] }).put(m.dark, new THREE.SphereGeometry(0.06, 14, 10), { at: [0, 0.08, 0], size: [0.85, 1.2, 1] });
  head.armor(mirrored([[0, 0.23], [0.025, 0.12], [0.055, 0.08], [0.05, 0], [0, -0.085]]), 0.05, { at: [0, 0.08, 0.04] }).armor([[0.05, -0.03], [0.13, 0.17], [0.02, 0.1], [-0.05, 0.05], [-0.04, -0.03]], 0.02, { twin: true, at: [0.052, 0.08, -0.01], turn: [0, 1.4, 0] });
  head.put(m.core, new THREE.BoxGeometry(0.026, 0.006, 0.01), { twin: true, at: [0.026, 0.092, 0.078], turn: [0, 0.75, 0.3] });
  const arm = (side) => {
    const flip = side < 0, root = new Part(chest.group, side * 0.165, 0.24, 0, flip);
    root.put(m.dark, rod(0.034, 0.026, 0.24)).armor(PAULDRON, 0.05, { at: [0.025, 0.02, 0], turn: [0, 1.57, 0], size: 0.6 }).armor(PAULDRON, 0.05, { at: [0.0, 0.02, 0.03], turn: [0, 0.3, 0], size: 0.55 }).bake();
    const joint = new Part(root.group, 0, -0.24, 0, flip);
    joint.put(m.dark, rod(0.026, 0.02, 0.23)).armor([[-0.03, 0.06], [0.02, 0.09], [0.035, -0.08], [0, -0.18], [-0.03, -0.08]], 0.025, { at: [0.02, -0.07, 0], turn: [0, 1.57, 0] });
    for (let i = 0; i < 4; i++) joint.put(m.gold, new THREE.ConeGeometry(0.007, 0.09, 5), { at: [0, -0.27, 0.018 - i * 0.012], turn: [Math.PI, 0, 0] });
    joint.bake(); root.group.rotation.z = side * 0.18;
    return { root: root.group, joint: joint.group };
  };
  const arms = [arm(1), arm(-1)];
  // Two rows of blade feathers per wing, folding from the shoulder
  const wing = (side) => {
    const w = new Part(chest.group, side * 0.06, 0.24, -0.11, side < 0);
    w.put(m.dark, cord([[0, 0, 0], [0.22, 0.2, -0.05], [0.5, 0.32, -0.09]], 0.022)).armor([[-0.02, -0.05], [0.24, 0.1, 1], [0.56, 0.3], [0.5, 0.4], [0.2, 0.28, 1], [-0.03, 0.08]], 0.04, { at: [0, 0, 0.01] });
    for (let i = 0; i < 9; i++) { const k = i / 8, a = -0.95 - k * 1.45; w.armor(FEATHER, 0.02, { at: [0.5 - k * 0.42, 0.32 - k * 0.28, -0.06 - i * 0.006], turn: [0, 0, a], size: [1.25, 1.12 - k * 0.5, 1] }); }
    for (let i = 0; i < 6; i++) { const k = i / 5, a = -1.1 - k * 1.2; w.armor(FEATHER, 0.02, { plate: m.gold, at: [0.42 - k * 0.32, 0.27 - k * 0.2, -0.03], turn: [0, 0, a], size: [0.9, 0.5 - k * 0.15, 1] }); }
    return w.bake().group;
  };
  const wings = [wing(1), wing(-1)];
  chest.bake(); head.bake();
  const ring = halo(head.group, 0.32, 0.15), beats = [pulse(chest.group, 0, 0.17, 0.115, 0.028)];
  return alive({ group, beats, height: 2.3, focus: 1.5 }, (k, { talking }, look, idle) => {
    lift.position.y = 0.06 + Math.sin(k * 1.4) * 0.04;
    head.group.rotation.set(idle ? 0.25 : 0, look, 0); chest.group.rotation.y = look * 0.2;
    wings.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.y = s * (0.3 + Math.sin(k * 1.4 + 0.6) * 0.13); w.rotation.z = s * Math.sin(k * 1.4) * 0.05; });
    arms.forEach((a, i) => { const tap = talking ? 0 : Math.max(0, Math.sin(k * 11 + i * 3)) * 0.08; a.root.rotation.x = talking ? -0.55 + Math.sin(k * 2.6 + i * 2) * 0.22 : -0.65; a.joint.rotation.x = -0.6 - tap; });
    ring.rotation.y = k * 0.6;
  });
}

// ---------- Observer: the watching drone ----------
export function makeObserver() {
  const m = materials(), group = new THREE.Group();
  const drone = (r) => {
    const g = new Part(group), n = 6;
    g.put(m.dark, new THREE.SphereGeometry(r * 0.93, 28, 20));
    // Six shell plates with glowing gaps, open around the eye
    for (let i = 0; i < n; i++) {
      const from = (i / n) * Math.PI * 2 + 0.07, span = (Math.PI * 2) / n - 0.14;
      const shell = (r1, a, b, lo, hi) => surface(8, 10, (u, v) => { const th = lo + v * (hi - lo), ph = a + u * (b - a), swell = r1 * (1 + 0.05 * Math.sin(v * Math.PI) - 0.035 * Math.abs(u - 0.5)); return [Math.cos(ph) * Math.sin(th) * swell, Math.sin(ph) * Math.sin(th) * swell, Math.cos(th) * swell]; });
      g.put(m.ivory, shell(r, from, from + span, 0.62 + (i % 2) * 0.14, 2.86)).put(m.gold, shell(r * 0.985, from - 0.025, from + span + 0.025, 0.585 + (i % 2) * 0.14, 2.92));
      g.put(m.ember, cord([0.75, 1.3, 1.9, 2.5].map((th) => [Math.cos(from - 0.07) * Math.sin(th) * r * 0.955, Math.sin(from - 0.07) * Math.sin(th) * r * 0.955, Math.cos(th) * r * 0.955]), r * 0.012));
    }
    for (const [q, z, tube, mat] of [[0.46, 0.86, 0.045, m.dark], [0.36, 0.92, 0.022, m.gold], [0.25, 0.94, 0.02, m.core]]) g.put(mat, new THREE.TorusGeometry(r * q, r * tube, 8, 36), { at: [0, 0, r * z] });
    for (const [x, y, l] of [[0, -0.95, 0.55], [0.22, -0.92, 0.34], [-0.22, -0.92, 0.38]]) g.put(m.dark, new THREE.ConeGeometry(r * 0.07, r * l, 5), { at: [r * x, r * (y - l / 2), 0], turn: [Math.PI, 0, 0] });
    for (const a of [0.7, Math.PI - 0.7]) g.armor([[-0.1, 0], [0.1, 0], [0.03, 0.5]], 0.05, { at: [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, -r * 0.1], turn: [0, 0, a - Math.PI / 2], size: r });
    return g.bake().group;
  };
  const main = drone(0.4), scouts = [drone(0.1), drone(0.085)];
  const beats = [pulse(main, 0, 0, 0.385, 0.05)];
  // Scanning light swept across the desk
  const ray = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.85, 24, 1, true).translate(0, -0.425, 0).rotateX(-0.95), new THREE.MeshBasicMaterial({ color: 0xff2a22, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  ray.position.set(0, 1.5, 0.36); group.add(ray);
  return alive({ group, beats, height: 2.06, focus: 1.45 }, (k, state, look, idle) => {
    main.position.set(0, 1.5 + Math.sin(k * 1.2) * 0.04, 0); main.rotation.set(idle ? 0.35 + Math.sin(k * 0.8) * 0.1 : 0, idle ? Math.sin(k * 0.5) * 0.4 : look, Math.sin(k * 0.7) * 0.05);
    ray.visible = idle; ray.rotation.y = Math.sin(k * 0.5) * 0.4;
    scouts.forEach((s, i) => { const a = k * (0.5 + i * 0.13) + i * 3.4; s.position.set(Math.cos(a) * 0.72, 1.6 + i * 0.18 + Math.sin(k * 1.7 + i) * 0.06, Math.sin(a) * 0.45); s.rotation.y = -a; });
  });
}

// ---------- Talon: the falcon that finds things ----------
export function makeTalon() {
  const m = materials(), group = new THREE.Group();
  const stand = new Part(group);
  stand.put(m.dark, new THREE.CylinderGeometry(0.24, 0.3, 0.07, 28), { at: [0, 0.035, 0] }).put(m.gold, new THREE.TorusGeometry(0.25, 0.014, 8, 40), { at: [0, 0.075, 0], turn: [Math.PI / 2, 0, 0] });
  stand.put(m.dark, rod(0.04, 0.062, 0.9), { at: [0, 0.95, 0] }).put(m.gold, new THREE.TorusGeometry(0.055, 0.014, 8, 24), { at: [0, 0.6, 0], turn: [Math.PI / 2, 0, 0] });
  stand.put(m.dark, new THREE.CylinderGeometry(0.034, 0.034, 0.78, 14), { at: [0, 0.96, 0], turn: [0, 0, Math.PI / 2] }).put(m.gold, new THREE.OctahedronGeometry(0.055, 0), { twin: true, at: [0.42, 0.96, 0] }).bake();

  // Body, leaning forward over the perch
  const body = new Part(group, 0, 1, 0), girth = (v) => 0.05 + 0.155 * Math.sin(0.35 + v * 2.35), lean = (v) => -0.1 + v * 0.13;
  body.put(m.dark, surface(26, 16, (u, v) => { const a = -u * Math.PI * 2, r = girth(v); return [Math.cos(a) * r, 0.1 + v * 0.62, Math.sin(a) * r * 1.05 + lean(v)]; }));
  for (let row = 0; row < 5; row++) {
    const v = 0.24 + row * 0.15, wide = 2 + (row % 2);
    for (let i = 0; i < wide; i++) {
      const a = (i + (wide === 2 ? 0.5 : 0)) * 0.52, r = girth(v) + 0.006, here = { at: [Math.sin(a) * r, 0.16 + v * 0.62, Math.cos(a) * r * 1.05 + lean(v)], turn: [-0.16, a, Math.PI], size: [1.75, 0.235, 1] };
      body.armor(FEATHER, 0.03, { ...here, twin: a > 0, plate: row === 4 ? m.gold : m.ivory });
    }
  }
  for (let i = -2; i <= 2; i++) body.armor(FEATHER, 0.02, { at: [i * 0.035, 0.24, -0.15 - Math.abs(i) * 0.008], turn: [0.42, Math.PI, Math.PI + i * 0.09], size: [1.3, 0.62 - Math.abs(i) * 0.05, 1], plate: i % 2 ? m.gold : m.ivory });
  // Legs, with gold talons locked around the bar
  body.put(m.dark, rod(0.05, 0.022, 0.24), { twin: true, at: [0.095, 0.2, -0.03], turn: [0.06, 0, 0] });
  body.armor([[-0.05, 0.1], [0.05, 0.1], [0.045, -0.04], [0, -0.14], [-0.045, -0.04]], 0.04, { twin: true, at: [0.098, 0.15, 0.03], turn: [-0.05, 0.2, 0] });
  for (const x of [-0.032, 0, 0.032]) body.put(m.gold, new THREE.TorusGeometry(0.044, 0.0095, 6, 14, 3.6).rotateY(Math.PI / 2), { twin: true, at: [0.095 + x, -0.04, 0], turn: [0.5, 0, 0] });

  // Folded wings that lift when it talks
  const wing = (side) => {
    const w = new Part(body.group, side * 0.165, 0.62, -0.02, side < 0);
    w.armor([[-0.13, 0.04], [0, 0.13, 1], [0.12, 0.06], [0.13, -0.12], [0.02, -0.26], [-0.1, -0.14]], 0.06, { at: [0.045, -0.02, 0], turn: [0.1, 1.45, 0] });
    for (let i = 0; i < 7; i++) { const k = i / 6; w.armor(FEATHER, 0.02, { at: [0.035 - k * 0.012, -0.1 + k * 0.03, 0.05 - k * 0.15], turn: [0.16 + k * 0.32, 1.5, Math.PI], size: [1.25, 0.6 + k * 0.17, 1] }); }
    for (let i = 0; i < 5; i++) { const k = i / 4; w.armor(FEATHER, 0.02, { plate: m.gold, at: [0.058, -0.06 + k * 0.03, 0.05 - k * 0.12], turn: [0.14 + k * 0.3, 1.5, Math.PI], size: [1.15, 0.36 + k * 0.05, 1] }); }
    return w.bake().group;
  };
  const wings = [wing(1), wing(-1)];

  // Head: hooked beak, swept crest, and a spyglass over one eye
  const neck = new THREE.Group(); neck.position.set(0, 0.74, 0.05); body.group.add(neck);
  const head = new Part(neck);
  head.put(m.dark, new THREE.SphereGeometry(0.098, 20, 16), { at: [0, 0.07, 0.01], size: [0.95, 1, 1.12] });
  head.armor(mirrored([[0, 0.12], [0.05, 0.1], [0.082, 0.02], [0.05, -0.035], [0, -0.02]]), 0.045, { at: [0, 0.095, 0.075], turn: [-0.42, 0, 0] });
  head.armor([[-0.02, -0.05], [0.07, -0.03], [0.09, 0.04], [-0.01, 0.075], [-0.12, 0.05]], 0.03, { twin: true, at: [0.078, 0.07, 0], turn: [0, 1.35, 0] });
  head.put(m.gold, new THREE.ConeGeometry(0.036, 0.13, 10).rotateX(Math.PI / 2), { at: [0, 0.055, 0.17], turn: [0.32, 0, 0], size: [0.85, 1.15, 1] }).put(m.gold, new THREE.ConeGeometry(0.017, 0.06, 8).rotateX(Math.PI), { at: [0, 0.018, 0.219], turn: [-0.2, 0, 0] });
  for (let i = -1; i <= 1; i++) head.armor(FEATHER, 0.02, { at: [i * 0.035, 0.12, -0.05], turn: [-1.05 - Math.abs(i) * 0.12, 0, i * -0.22], size: [0.8, 0.25 - Math.abs(i) * 0.05, 1], plate: i ? m.gold : m.ivory });
  head.put(m.core, new THREE.SphereGeometry(0.017, 12, 10), { twin: true, at: [0.062, 0.085, 0.088], size: [1, 0.8, 0.7] });
  head.put(m.gold, new THREE.CylinderGeometry(0.036, 0.031, 0.075, 20, 1, true).rotateX(Math.PI / 2), { at: [0.066, 0.086, 0.12], turn: [0, 0.32, 0] }).put(m.dark, new THREE.TorusGeometry(0.036, 0.008, 8, 24), { at: [0.078, 0.086, 0.156], turn: [0, 0.32, 0] });
  head.bake(); body.bake();

  const beats = [pulse(body.group, 0, 0.47, 0.2, 0.03)];
  // Birds don't pan. They snap to a new spot and hold it.
  let spot = 0, until = 0, turn = 0, tip = 0;
  return alive({ group, beats, height: 2.12, focus: 1.62 }, (k, { talking }, look, idle) => {
    if (k > until) { spot = (Math.random() - 0.5) * 2.2; until = k + 0.7 + Math.random() * 2.2; }
    turn += ((idle ? spot : look) - turn) * 0.24;
    tip += ((idle ? 0.12 : Math.sin(k * 0.9) * 0.16) - tip) * 0.1;
    neck.rotation.set(talking ? Math.sin(k * 9) * 0.05 : 0.04, turn, tip);
    body.group.rotation.set(0.07 + Math.sin(k * 1.3) * 0.012, look * 0.22, 0);
    const lift = talking ? 0.5 + Math.sin(k * 3.2) * 0.12 : 0.05 + Math.max(0, Math.sin(k * 0.45) - 0.93) * 4;
    wings.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.z += (s * lift - w.rotation.z) * 0.12; });
  });
}

export const CREW = {
  'code-reviewer': () => makeAegis(),
  'mobile-dev': () => makeAegis({ cape: 'tornBlack', sword: false }),
  'backend-dev': makeBulwark,
  'qa-tester': makeRavager,
  marketing: makeSeraph,
  operations: makeObserver,
  scout: makeTalon,
};
