// Saad's rider at night: the same helmet and race boots, with a long torn
// crimson coat, silver crests and a heavy sword on the back. Faces +z.
import * as THREE from 'three';
import { toon } from './kit.js';
import { makeBoot, makeHelmet, walker } from './rider.js';
import { Part, cord, flatShape, flow, materials, rod, surface, wrinkled } from './forge.js';

const CROSS = [[0, 0.5], [0.05, 0.4], [0.035, 0.2], [0.12, 0.24], [0.17, 0.32], [0.2, 0.2], [0.33, 0.13], [0.2, 0.07], [0.16, -0.04], [0.11, 0.03], [0.035, 0.05], [0.045, -0.3], [0.09, -0.36], [0.03, -0.4], [0, -0.62]];
const mirrored = (half) => [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];

// Torso outline: how wide the body is at each height, then a ring around it.
const WIDTH = [[0, 0.145], [0.14, 0.142], [0.3, 0.178], [0.42, 0.185], [0.49, 0.15], [0.54, 0.085]];
function girth(y) {
  for (let i = 1; i < WIDTH.length; i++) if (y <= WIDTH[i][0]) { const [y0, r0] = WIDTH[i - 1], [y1, r1] = WIDTH[i], k = (y - y0) / (y1 - y0); return r0 + (r1 - r0) * k * k * (3 - 2 * k); }
  return WIDTH.at(-1)[1];
}
const ring = (angle, y, extra = 0) => { const r = girth(y) + extra; return [Math.sin(angle) * r * 1.18, y, Math.cos(angle) * r * 0.82]; };

function makeSword(parent) {
  const m = materials(), s = new Part(parent);
  // Hilt at the origin, blade running down
  s.put(m.grip, rod(0.019, 0.021, 0.26), { at: [0, 0.27, 0] });
  for (let i = 0; i < 6; i++) s.put(m.silver, new THREE.TorusGeometry(0.0205, 0.004, 6, 14), { at: [0, 0.05 + i * 0.038, 0], turn: [1.35, 0, 0] });
  s.put(m.silver, new THREE.OctahedronGeometry(0.04), { at: [0, 0.3, 0], size: [0.9, 1.2, 0.9] });
  for (const a of [0, 2.1, 4.2]) s.put(m.silver, new THREE.ConeGeometry(0.012, 0.06, 6), { at: [Math.cos(a) * 0.028, 0.325, Math.sin(a) * 0.028], turn: [0, 0, -Math.cos(a) * 0.5] });
  for (const back of [0, Math.PI]) {
    s.armor([[0.0, 0.06], [0.06, 0.05], [0.2, 0.11, 1], [0.25, -0.03], [0.17, 0.02, 1], [0.13, -0.1], [0.08, -0.03], [0.05, -0.16], [0, -0.1]], 0.035, { plate: m.silver, rim: m.dark, twin: true, turn: [0, back, 0], ridge: [[0.03, 0.02], [0.17, 0.03]] });
    s.armor([[0, 0.02], [0.05, -0.04], [0.056, -0.3], [0.075, -0.36], [0.056, -0.42], [0.052, -0.82], [0.03, -1.02], [0, -1.16], [-0.03, -1.02], [-0.052, -0.82], [-0.056, -0.42], [-0.075, -0.36], [-0.056, -0.3], [-0.05, -0.04]], 0.017, { plate: m.silver, rim: m.dark, edge: 0.22, turn: [0, back, 0], ridge: [[0, 0], [0, -1.08]] });
  }
  s.put(m.core, new THREE.OctahedronGeometry(0.022), { at: [0, 0, 0], size: [0.8, 1.3, 2] });
  for (const z of [-0.018, 0.018]) s.put(m.ember, cord([[0, -0.08, z], [0.012, -0.24, z], [-0.01, -0.42, z], [0.008, -0.6, z], [0, -0.78, z]], 0.0035));
  return s.bake();
}

export function makeHunter() {
  const m = materials();
  const group = new THREE.Group(), hips = new THREE.Group(), chest = new THREE.Group(), head = new THREE.Group();
  group.add(hips); hips.add(chest); chest.add(head); head.position.y = 0.535;
  const boot = { black: m.dark, white: toon(0xd9dbe0, undefined, { roughness: 0.4 }), red: toon(0xc2101c, undefined, { roughness: 0.3 }) };

  // ---------- Body and coat ----------
  const torso = new Part(chest);
  torso.put(m.hide, surface(36, 18, (u, v) => ring(-u * Math.PI * 2, v * 0.54)));
  torso.put(m.hide, rod(0.066, 0.075, 0.12), { at: [0, 0.6, 0] });
  // Coat body, open at the front and wider toward the collar, with zip teeth on both edges
  const open = (v) => 0.42 + v * 0.38;
  const coatBody = (u, v) => { const o = open(v), a = o + u * (Math.PI * 2 - o * 2), y = v * 0.52; return ring(a, y, 0.022 + 0.005 * Math.sin(v * 21 + Math.sin(a * 3) * 2)); };
  torso.put(m.coat, surface(48, 18, coatBody));
  for (const u of [0, 1]) torso.put(m.silver, cord([0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => coatBody(u, v)), 0.0065));
  // Tall collar, flaring out behind the helmet
  const collar = (u, v) => { const a = 0.75 + u * (Math.PI * 2 - 1.5), back = 0.5 - Math.cos(a) * 0.5, r = 0.115 + v * (0.052 + back * 0.02); return [Math.sin(a) * r * 1.15, 0.49 + v * (0.1 + back * 0.055), Math.cos(a) * r - 0.005]; };
  torso.put(m.coat, surface(32, 6, collar)); torso.put(m.silver, cord(Array.from({ length: 13 }, (_, i) => collar(i / 12, 1)), 0.005, 40));
  // Lapels folded back
  torso.armor([[0, 0], [0.05, 0.03], [0.1, 0.17], [0.07, 0.29], [0.02, 0.2]], 0.016, { plate: m.coat, rim: m.grip, twin: true, at: [0.06, 0.2, 0.143], turn: [-0.08, 0.42, -0.06] });
  // Chest straps, belt and buckles
  for (const [y, tilt] of [[0.15, 0.1], [0.075, -0.06]]) { torso.put(m.hide, new THREE.BoxGeometry(0.17, 0.026, 0.012), { at: [0.09, y, 0.145], turn: [0, 0.42, tilt] }); torso.put(m.silver, new THREE.TorusGeometry(0.02, 0.005, 4, 4), { at: [0.12, y, 0.143], turn: [0, 0.6, Math.PI / 4 + tilt] }); }
  torso.put(m.dark, new THREE.TorusGeometry(0.16, 0.026, 8, 36), { at: [0, 0, 0], turn: [Math.PI / 2, 0, 0], size: [1.12, 0.82, 1.1] });
  torso.put(m.silver, new THREE.TorusGeometry(0.034, 0.008, 4, 4), { at: [0, 0, 0.155], turn: [0, 0, Math.PI / 4] });
  // The crest on the back
  torso.put(m.silver, flatShape(mirrored(CROSS), 0.012), { at: [0, 0.3, -0.178], turn: [-0.05, Math.PI, 0], size: 0.38 });
  torso.bake();

  const sword = makeSword(chest);
  sword.group.position.set(-0.23, 0.56, -0.235); sword.group.rotation.set(0.05, 0, 0.33);

  // Skirt of the coat: torn hem, trailing behind when moving
  const hem = (u) => { const k = u * 23, f = k - Math.floor(k), n = Math.sin(Math.floor(k) * 12.9) * 0.5 + 0.5; return 0.66 + 0.09 * n - Math.abs(f - 0.5) * (0.1 + 0.13 * n); };
  const swing = flow(hips, m.coat, 92, 14, (u, v, t, wind) => {
    const o = 0.42 + v * 0.42, a = o + u * (Math.PI * 2 - o * 2), back = 0.5 - Math.cos(a) * 0.5, loose = v * v;
    const r = 0.167 + v * 0.15 + loose * 0.05 + 0.017 * v * Math.sin(a * 9 + 1) + loose * 0.016 * Math.sin(t * 2.1 + a * 4 + v * 3) * (1 + wind);
    const y = 0.02 - v * hem(u) + loose * wind * 0.1 * back;
    return [Math.sin(a) * r * (1.16 + wind * 0.08 * loose), y, Math.cos(a) * r * 0.9 - loose * back * (0.07 + wind * 0.27) + loose * wind * 0.05 * Math.sin(t * 9 + a * 2)];
  });

  // ---------- Arms ----------
  const arm = (side) => {
    const flip = side < 0, root = new Part(chest, side * 0.225, 0.43, 0, flip);
    root.put(m.coat, new THREE.SphereGeometry(0.083, 18, 12), { at: [0.008, -0.01, 0], size: [1, 0.95, 1.02] }).put(m.coat, wrinkled(0.079, 0.066, 0.27, 1.1, side));
    // Silver crests: a plate over the shoulder and a flower on the sleeve
    root.armor([[-0.095, -0.02], [-0.07, 0.07, 1], [0, 0.105], [0.07, 0.07, 1], [0.095, -0.02], [0.045, -0.035], [0, -0.075], [-0.045, -0.035]], 0.026, { plate: m.silver, rim: m.dark, bend: 4, at: [0.055, 0.045, 0], turn: [-0.75, Math.PI / 2, 0, 'YXZ'] });
    root.put(m.silver, flatShape(mirrored(CROSS), 0.02), { at: [0.077, -0.1, 0], turn: [0, Math.PI / 2, 0], size: 0.15 });
    root.bake();
    const joint = new Part(root.group, 0, -0.27, 0, flip);
    joint.put(m.coat, wrinkled(0.071, 0.068, 0.07, 1.6, 2)).put(m.hide, new THREE.TorusGeometry(0.06, 0.013, 8, 20), { at: [0, -0.072, 0], turn: [Math.PI / 2, 0, 0] });
    joint.put(m.skin, rod(0.045, 0.041, 0.06), { at: [0, -0.07, 0] });
    joint.put(m.hide, wrinkled(0.053, 0.043, 0.13, 0.5, 5), { at: [0, -0.115, 0] });
    joint.armor([[-0.035, 0.07], [0, 0.095], [0.035, 0.07], [0.03, -0.05], [0, -0.075], [-0.03, -0.05]], 0.02, { plate: m.dark, rim: m.silver, at: [0.046, -0.17, 0], turn: [0, Math.PI / 2, 0] });
    for (const y of [-0.135, -0.205]) joint.put(m.dark, new THREE.TorusGeometry(0.05, 0.006, 6, 18), { at: [0, y, 0], turn: [Math.PI / 2, 0, 0] });
    // Glove: palm, curled fingers, knuckle guards, and red heat in the seams
    joint.put(m.hide, new THREE.SphereGeometry(0.05, 14, 10), { at: [0, -0.285, 0.004], size: [0.62, 1.05, 0.95] });
    for (let i = 0; i < 4; i++) { const z = 0.034 - i * 0.022; joint.put(m.dark, cord([[0.004, -0.32, z], [0.008, -0.36, z], [-0.014, -0.385, z]], 0.0105, 6)).put(m.dark, new THREE.OctahedronGeometry(0.013), { at: [0.024, -0.318, z] }).put(m.core, cord([[0.031, -0.255, z * 0.8], [0.032, -0.285, z], [0.027, -0.305, z]], 0.003, 5)); }
    joint.put(m.dark, cord([[0, -0.27, 0.045], [-0.008, -0.31, 0.062], [-0.018, -0.335, 0.05]], 0.012, 6));
    joint.bake();
    return { root: root.group, joint: joint.group };
  };

  // ---------- Legs ----------
  const leg = (side) => {
    const flip = side < 0, root = new Part(hips, side * 0.095, -0.02, 0, flip);
    root.put(m.hide, wrinkled(0.096, 0.07, 0.45, 1, side * 3));
    for (const y of [-0.17, -0.235]) root.put(m.dark, new THREE.TorusGeometry(0.092 + (y + 0.17) * 0.1, 0.0085, 6, 22), { at: [0, y, 0], turn: [Math.PI / 2 + 0.07, 0, 0] }).put(m.silver, new THREE.TorusGeometry(0.016, 0.004, 4, 4), { at: [0.05, y, 0.078], turn: [0, 0.55, Math.PI / 4] });
    root.bake();
    const joint = new Part(root.group, 0, -0.44, 0, flip);
    joint.put(m.hide, wrinkled(0.074, 0.06, 0.24, 1.2, side));
    joint.armor([[-0.05, 0.06], [0, 0.1], [0.05, 0.06], [0.045, -0.04], [0, -0.11], [-0.045, -0.04]], 0.035, { plate: m.dark, rim: m.silver, bend: 6, at: [0, 0, 0.066] });
    joint.bake();
    const shoe = new THREE.Group(); shoe.position.y = -0.04; joint.group.add(shoe);
    makeBoot(shoe, side, boot);
    return { root: root.group, joint: joint.group };
  };

  const p = { group, hips, chest, head, armL: arm(1), armR: arm(-1), legL: leg(1), legR: leg(-1) };
  const dome = makeHelmet(head, { shellBlack: toon(0x202228, undefined, { roughness: 0.34, metalness: 0.3 }), black: m.dark, red: boot.red });
  dome.scale.setScalar(0.76); dome.position.y = 0.035;

  const walk = walker(p, 0.93, 0.24);
  let wind = 0;
  p.animate = (dt, speed, t) => {
    walk(dt, speed, t);
    wind += (Math.min(1, speed / 5) - wind) * Math.min(1, dt * 4);
    swing(t, wind);
  };
  return p;
}
