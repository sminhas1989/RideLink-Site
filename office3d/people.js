// The body everyone shares, the robot crew, and the bike. People face +z.
import * as THREE from 'three';
import { LIME, NIGHT, add, box, drawn, glow, outline, shiny, toon } from './kit.js';

export const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);

// Upper and lower segment with a joint between them, hanging down from the pivot.
function limb(parent, x, y, radius, upper, lower, topMaterial, lowMaterial, end) {
  const root = new THREE.Group();
  root.position.set(x, y, 0);
  parent.add(root);
  add(root, capsule(radius, upper - radius), topMaterial, 0, -upper / 2, 0);
  const joint = new THREE.Group();
  joint.position.y = -upper;
  root.add(joint);
  add(joint, capsule(radius * 0.88, lower - radius), lowMaterial, 0, -lower / 2, 0);
  end(joint, -lower);
  return { root, joint };
}

export function body({ jacket, trim, pants, boots, gloves }) {
  const group = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.82;
  group.add(hips);
  const chest = new THREE.Group();
  hips.add(chest);
  const torso = add(chest, capsule(0.19, 0.24), jacket, 0, 0.25, 0);
  torso.scale.set(1.12, 1, 0.8);
  const hem = add(chest, new THREE.CylinderGeometry(0.19, 0.2, 0.1, 18), trim, 0, 0.02, 0);
  hem.scale.z = 0.8;
  const shoulders = add(chest, capsule(0.1, 0.3), jacket, 0, 0.42, 0);
  shoulders.rotation.z = Math.PI / 2;
  add(chest, new THREE.CylinderGeometry(0.075, 0.1, 0.1, 14), trim, 0, 0.53, 0);
  const hand = (joint, y) => { add(joint, new THREE.SphereGeometry(0.072, 14, 10), gloves, 0, y - 0.03, 0); add(joint, new THREE.CylinderGeometry(0.072, 0.066, 0.06, 14), trim, 0, y + 0.05, 0); };
  const foot = (joint, y) => { box(joint, 0.15, 0.11, 0.28, boots, 0, y - 0.03, 0.05, 0.05); };
  const armL = limb(chest, 0.265, 0.42, 0.072, 0.25, 0.23, jacket, jacket, hand);
  const armR = limb(chest, -0.265, 0.42, 0.072, 0.25, 0.23, jacket, jacket, hand);
  const legL = limb(hips, 0.105, 0, 0.09, 0.38, 0.36, pants, pants, foot);
  const legR = limb(hips, -0.105, 0, 0.09, 0.38, 0.36, pants, pants, foot);
  const head = new THREE.Group();
  head.position.y = 0.6;
  chest.add(head);
  return { group, hips, chest, head, armL, armR, legL, legR };
}

export function makeRobot(color) {
  const white = toon(NIGHT ? 0xaab2bd : 0xeef2f6, undefined, { metalness: 0.85, roughness: 0.3 }), dark = toon(NIGHT ? 0x101216 : 0x2a313c);
  const jacket = toon(color, undefined, { metalness: 0.55, roughness: 0.32 });
  if (NIGHT) jacket.color.multiplyScalar(0.62);
  const p = body({ jacket, trim: white, pants: toon(NIGHT ? 0x22252b : 0x4d5868), boots: toon(0x2a313c), gloves: white });
  box(p.chest, 0.1, 0.26, 0.03, white, 0, 0.3, 0.145, 0.014);
  box(p.chest, 0.028, 0.16, 0.02, toon(0x1b2028), 0, 0.32, 0.165, 0.009);
  box(p.head, 0.46, 0.37, 0.38, white, 0, 0.2, 0, 0.13);
  const face = drawn(256, 176, (g, w, h, mood = 0) => {
    g.fillStyle = '#10202b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#a6ff3d'; g.strokeStyle = '#a6ff3d'; g.lineCap = 'round'; g.lineWidth = 11;
    for (const x of [78, 178]) {
      if (mood === 1) { g.fillRect(x - 17, 74, 34, 8); }
      else { g.beginPath(); g.roundRect(x - 14, 46, 28, 56, 14); g.fill(); }
    }
    g.beginPath();
    if (mood === 2) { g.arc(128, 116, 21, 0, Math.PI); g.fill(); }
    else { g.arc(128, 104, 24, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
  });
  const screen = box(p.head, 0.37, 0.255, 0.03, dark, 0, 0.2, 0.185, 0.014);
  screen.userData.plain = true;
  const glass = add(p.head, new THREE.PlaneGeometry(0.345, 0.235), new THREE.MeshBasicMaterial({ map: face, toneMapped: false }), 0, 0.2, 0.2025, false);
  glass.userData.plain = true;
  if (NIGHT) glass.material.color.setScalar(1.7);
  for (const side of [-1, 1]) {
    const ear = add(p.head, new THREE.CylinderGeometry(0.085, 0.085, 0.05, 20), jacket, side * 0.24, 0.2, 0);
    ear.rotation.z = Math.PI / 2;
  }
  add(p.head, new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), dark, 0, 0.43, 0);
  add(p.head, new THREE.SphereGeometry(0.04, 14, 10), jacket, 0, 0.5, 0);
  outline(p.group);

  // Sitting at a desk
  p.hips.position.y = 0.56;
  for (const leg of [p.legL, p.legR]) { leg.root.rotation.x = -1.5; leg.joint.rotation.x = 1.45; }
  const seed = Math.random() * 9;
  let mood = 0, look = 0;
  p.animate = (dt, t, { talking, playerAngle }) => {
    const k = t + seed;
    for (const [arm, side] of [[p.armL, 1], [p.armR, -1]]) {
      const tap = talking ? 0 : Math.max(0, Math.sin(k * 11 + side * 1.6)) * 0.09 * (Math.sin(k * 0.7) > -0.3 ? 1 : 0);
      const gesture = talking && side < 0 ? Math.sin(k * 3.4) * 0.22 - 0.45 : 0;
      arm.root.rotation.x += ((-0.62 + gesture) - arm.root.rotation.x) * Math.min(1, dt * 8);
      arm.root.rotation.z = -side * 0.12;
      arm.joint.rotation.x = -0.95 - tap + gesture * 0.6;
    }
    look += ((playerAngle ?? 0) - look) * Math.min(1, dt * 5);
    p.head.rotation.y = look;
    p.head.rotation.x = playerAngle === null && !talking ? 0.16 + Math.sin(k * 0.9) * 0.03 : Math.sin(k * 2) * 0.03;
    p.chest.scale.y = 1 + Math.sin(k * 2.1) * 0.008;
    const want = (k % 4.3) < 0.13 ? 1 : talking && Math.sin(k * 15) > 0 ? 2 : 0;
    if (want !== mood) { mood = want; face.repaint(mood); }
  };
  return p;
}

// A sportbike facing +x.
export function makeBike() {
  const bike = new THREE.Group();
  const lime = toon(NIGHT ? 0x5fb800 : LIME, undefined, { metalness: 0.4, roughness: 0.18 }), black = toon(NIGHT ? 0x0d0e11 : 0x1c2027), grey = shiny(0x8d97a3), dark = toon(0x2d333d);
  const plate = (points, depth, material, bevel = 0.035) => {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
    return add(bike, geometry, material, 0, 0, -depth / 2);
  };
  for (const x of [-0.7, 0.72]) {
    add(bike, new THREE.TorusGeometry(0.255, 0.075, 14, 36), black, x, 0.33, 0);
    const rim = add(bike, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 28), dark, x, 0.33, 0);
    rim.rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) { const disc = add(bike, new THREE.TorusGeometry(0.115, 0.018, 8, 28), grey, x, 0.33, side * 0.055); disc.castShadow = false; }
    for (let i = 0; i < 5; i++) { const spoke = box(bike, 0.34, 0.035, 0.07, lime, x, 0.33, 0, 0.012); spoke.rotation.z = (i * Math.PI) / 5; }
  }
  plate([[-0.3, 0.3], [0.32, 0.26], [0.5, 0.42], [0.62, 0.66], [0.42, 0.72], [0.12, 0.62], [-0.32, 0.5]], 0.24, black);
  plate([[0.02, 0.42], [0.4, 0.38], [0.6, 0.6], [0.86, 0.74], [0.8, 0.86], [0.56, 0.98], [0.3, 0.94], [0.16, 0.74]], 0.3, lime);
  plate([[0.78, 0.74], [0.93, 0.76], [0.7, 0.93]], 0.2, black, 0.02);
  plate([[-0.22, 0.72], [-0.8, 0.96], [-0.9, 1.04], [-0.55, 1.0], [-0.12, 0.86]], 0.14, lime);
  const tank = add(bike, new THREE.SphereGeometry(0.2, 22, 16), lime, 0.14, 0.88, 0); tank.scale.set(1.35, 0.72, 0.85);
  const seat = add(bike, new THREE.CapsuleGeometry(0.09, 0.26, 6, 14), black, -0.27, 0.86, 0); seat.rotation.z = Math.PI / 2 - 0.12; seat.scale.z = 1.25;
  const screen = add(bike, new THREE.SphereGeometry(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), shiny(0x4fc3ff, { transparent: true, opacity: 0.45, roughness: 0.05 }), 0.6, 0.93, 0, false); screen.scale.set(0.95, 1, 0.8); screen.rotation.z = -0.7;
  for (const side of [-1, 1]) {
    const fork = add(bike, new THREE.CylinderGeometry(0.026, 0.026, 0.62, 12), shiny(0xd8a13a), 0.62, 0.6, side * 0.1); fork.rotation.z = 0.36;
    const grip = add(bike, new THREE.CylinderGeometry(0.02, 0.02, 0.2, 10), black, 0.42, 0.98, side * 0.24); grip.rotation.set(Math.PI / 2 - side * 0.12, 0, 0);
    box(bike, 0.04, 0.08, 0.14, black, 0.62, 1.1, side * 0.24, 0.018);
    const lamp = box(bike, 0.03, 0.035, 0.12, glow(0xdff4ff), 0.905, 0.79, side * 0.08, 0.012); lamp.castShadow = false;
  }
  box(bike, 0.62, 0.07, 0.06, dark, -0.4, 0.36, 0.1, 0.025); box(bike, 0.62, 0.07, 0.06, dark, -0.4, 0.36, -0.1, 0.025);
  const pipe = add(bike, new THREE.CylinderGeometry(0.06, 0.05, 0.42, 18), grey, -0.55, 0.46, 0.17); pipe.rotation.z = Math.PI / 2 - 0.35;
  box(bike, 0.03, 0.04, 0.16, glow(0xff3b3b), -0.925, 1.03, 0, 0.012);
  const stand = add(bike, new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8), dark, -0.05, 0.17, 0.2); stand.rotation.x = -0.45;
  bike.rotation.x = 0.07;
  return bike;
}
