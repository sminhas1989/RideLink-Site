// Saad's rider: matte black helmet with a fire iridium visor, SHFT hoodie with
// "See you at the redline" on the back, leather pants with knee sliders,
// black and orange gloves, white and red race boots. Faces +z.
import * as THREE from 'three';
import { NIGHT, add, box, drawn, outline, toon } from './kit.js';
import { body, capsule } from './people.js';

const RED = '#e8202c';

function print(width, height, paint) {
  return new THREE.MeshBasicMaterial({ map: drawn(width, height, (g, w, h) => { g.clearRect(0, 0, w, h); paint(g, w, h); }), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
}
// Bold leaning type with a red slash through one line, like the hoodie prints.
function slashed(g, text, x, y, size, width) {
  g.font = `italic 900 ${size}px "Arial Narrow", Impact, Arial, sans-serif`;
  g.fillStyle = '#e4e4e6';
  g.fillText(text, x, y, width);
}
function curved(parent, material, radius, height, arc, y, back) {
  // An open slice of a cylinder, so the print wraps around the chest.
  const mesh = add(parent, new THREE.CylinderGeometry(radius, radius, height, 24, 1, true, (back ? Math.PI : 0) - arc / 2, arc), material, 0, y, 0, false);
  mesh.scale.z = 0.8;
  mesh.userData.plain = true;
  return mesh;
}

export function makeRider() {
  const either = (day, night, look, extra) => (NIGHT ? toon(night, extra, look) : toon(day));
  // Night only: woven cloth and leather grain
  const grain = (size, cells) => {
    const map = drawn(size, size, (g, w, h) => {
      const image = g.createImageData(w, h);
      for (let i = 0; i < image.data.length; i += 4) { const v = 90 + Math.random() * 165; image.data.set([v, v, v, 255], i); }
      g.putImageData(image, 0, 0);
    });
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(cells, cells);
    return map;
  };
  const weave = NIGHT ? { bumpMap: grain(128, 3), bumpScale: 1.2 } : null, hide = NIGHT ? { bumpMap: grain(64, 1.6), bumpScale: 0.7 } : null;
  const hoodie = either(0x41454f, 0x2b2d35, { roughness: 0.82, metalness: 0 }, weave), rib = either(0x2d3038, 0x1c1d23, { roughness: 0.85, metalness: 0 }, weave), leather = either(0x31353f, 0x1e2026, { roughness: 0.36, metalness: 0.1 }, hide);
  const shellBlack = either(0x4b505b, 0x202228, { roughness: 0.34, metalness: 0.3 }), black = either(0x23262d, 0x0b0c0e, { roughness: 0.3 });
  const white = toon(0xf0f1f4), red = toon(0xe8202c), orange = toon(0xff6a13);
  const p = body({ jacket: hoodie, trim: rib, pants: leather, boots: black, gloves: black });

  // Hoodie: hood resting on the shoulders, front pocket, and both prints
  const hood = add(p.chest, new THREE.TorusGeometry(0.12, 0.062, 12, 24), hoodie, 0, 0.525, -0.035);
  hood.rotation.x = Math.PI / 2 - 0.28;
  const drop = add(p.chest, new THREE.SphereGeometry(0.15, 20, 14), hoodie, 0, 0.44, -0.125);
  drop.scale.set(1.05, 0.9, 0.62);
  const pocket = box(p.chest, 0.25, 0.13, 0.05, hoodie, 0, 0.1, 0.143, 0.024);
  pocket.rotation.x = 0.03;
  curved(p.chest, print(512, 160, (g, w, h) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    slashed(g, 'SHFT', w / 2, h / 2 + 4, 130, 400);
    g.strokeStyle = RED; g.lineWidth = 14; g.beginPath(); g.moveTo(60, 104); g.lineTo(452, 62); g.stroke();
  }), 0.2235, 0.075, 1.05, 0.33, false);
  curved(p.chest, print(512, 512, (g, w) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.translate(w / 2, 256); g.rotate(-0.09); g.translate(-w / 2, -256);
    slashed(g, 'SEE YOU', w / 2, 105, 170, 430);
    slashed(g, 'AT THE', w / 2 - 6, 256, 170, 360);
    slashed(g, 'REDLINE', w / 2, 408, 170, 460);
    g.strokeStyle = RED; g.lineWidth = 20; g.beginPath(); g.moveTo(10, 420); g.lineTo(500, 402); g.stroke();
  }), 0.2265, 0.27, 1.42, 0.2, true);

  // Knee sliders, boots, gloves
  for (const [leg, side] of [[p.legL, 1], [p.legR, -1]]) {
    const cup = add(leg.root, new THREE.SphereGeometry(0.1, 18, 12), leather, 0, -0.36, 0.018);
    cup.scale.set(1, 1.05, 1);
    const slider = add(leg.root, new THREE.SphereGeometry(0.062, 18, 12), black, side * 0.075, -0.35, 0.05);
    slider.scale.set(0.55, 1.15, 0.9);
    const shaft = add(leg.joint, new THREE.CylinderGeometry(0.098, 0.086, 0.21, 18), black, 0, -0.235, 0);
    shaft.scale.z = 1.08;
    box(leg.joint, 0.05, 0.11, 0.03, white, side * 0.045, -0.2, 0.088, 0.013).rotation.y = side * 0.4;
    box(leg.joint, 0.162, 0.095, 0.17, white, 0, -0.392, 0.125, 0.045);
    box(leg.joint, 0.166, 0.03, 0.31, black, 0, -0.437, 0.05, 0.014);
    box(leg.joint, 0.156, 0.15, 0.095, red, 0, -0.365, -0.078, 0.036);
    box(leg.joint, 0.045, 0.045, 0.02, red, 0, -0.17, -0.098, 0.009);
  }
  for (const arm of [p.armL, p.armR]) {
    box(arm.joint, 0.1, 0.034, 0.115, orange, 0, -0.262, 0.018, 0.015);
    box(arm.joint, 0.07, 0.022, 0.04, orange, 0, -0.198, 0.05, 0.01);
  }

  // Helmet
  const helmet = new THREE.Group();
  helmet.position.y = 0.015;
  p.head.add(helmet);
  const shell = add(helmet, new THREE.SphereGeometry(0.215, 30, 22), shellBlack, 0, 0.18, -0.008);
  shell.scale.set(0.95, 1.05, 1.12);
  const chin = add(helmet, capsule(0.082, 0.1), shellBlack, 0, 0.05, 0.138);
  chin.rotation.z = Math.PI / 2;
  chin.scale.set(1, 1, 1.15);
  const jaw = add(helmet, new THREE.CylinderGeometry(0.18, 0.15, 0.12, 22), shellBlack, 0, 0.05, 0.02);
  jaw.scale.z = 1.12;
  add(helmet, new THREE.TorusGeometry(0.146, 0.012, 8, 26), red, 0, -0.012, 0.012).rotation.x = Math.PI / 2;
  // Spoiler and top vents
  const wing = box(helmet, 0.27, 0.028, 0.13, shellBlack, 0, 0.315, -0.215, 0.013);
  wing.rotation.x = -0.2;
  for (const side of [-1, 1]) {
    const vent = box(helmet, 0.04, 0.026, 0.13, black, side * 0.075, 0.392, 0.02, 0.012);
    vent.rotation.x = 0.1;
    box(helmet, 0.022, 0.024, 0.03, red, side * 0.17, 0.075, -0.145, 0.01);
    const pivot = add(helmet, new THREE.CylinderGeometry(0.017, 0.017, 0.014, 14), toon(0xc9ced6), side * 0.2125, 0.2, 0.062);
    pivot.rotation.z = Math.PI / 2;
  }
  const badge = add(helmet, new THREE.SphereGeometry(0.2175, 18, 10, Math.PI / 2 - 0.26, 0.52, Math.PI * 0.235, 0.24), print(256, 128, (g, w, h) => {
    g.strokeStyle = '#a9adb5'; g.lineWidth = 9;
    g.beginPath(); g.ellipse(w / 2, h / 2, 110, 50, 0, 0, Math.PI * 2); g.stroke();
    g.font = 'italic 900 72px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c3c7ce'; g.fillText('KYT', w / 2, h / 2 + 4);
  }), 0, 0.18, -0.008, false);
  badge.scale.set(0.95, 1.05, 1.12);
  badge.userData.plain = true;
  // Fire iridium visor: navy at the hinges, gold edges, burning to red in the middle
  const fire = drawn(512, 256, (g, w, h) => {
    const across = g.createLinearGradient(0, 0, w, 0);
    for (const [at, color] of [[0, '#101a3c'], [0.1, '#1d2454'], [0.17, '#f4d13a'], [0.27, '#ff8a12'], [0.4, '#f03a12'], [0.52, '#c3121c'], [0.63, '#ef3a12'], [0.75, '#ff8a12'], [0.84, '#f4d13a'], [0.91, '#1d2454'], [1, '#101a3c']]) across.addColorStop(at, color);
    g.fillStyle = across; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? 'rgba(255,220,120,.16)' : 'rgba(70,0,20,.2)'; const x = 90 + ((i * 53) % 330); g.fillRect(x, 0, 3 + (i % 5) * 3, h); }
    const down = g.createLinearGradient(0, 0, 0, h);
    down.addColorStop(0, 'rgba(255,240,150,.75)'); down.addColorStop(0.1, 'rgba(255,240,150,0)'); down.addColorStop(0.8, 'rgba(60,0,30,.1)'); down.addColorStop(1, 'rgba(255,225,110,.6)');
    g.fillStyle = down; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(130, 26); g.lineTo(236, 26); g.lineTo(206, 74); g.lineTo(118, 74); g.fill();
  });
  const visor = add(helmet, new THREE.SphereGeometry(0.2195, 34, 16, Math.PI * 0.1, Math.PI * 0.8, Math.PI * 0.395, Math.PI * 0.235), new THREE.MeshStandardMaterial({ map: fire, emissiveMap: fire, emissive: 0xffffff, emissiveIntensity: NIGHT ? 1.5 : 0.5, roughness: 0.12, metalness: 0.35 }), 0, 0.185, 0.004);
  visor.scale.set(0.98, 1.05, 1.13);
  visor.userData.plain = true;
  outline(p.group);
  // Leaner and taller at night, closer to a real rider
  if (NIGHT) { p.group.scale.set(0.98, 1.1, 0.98); p.head.scale.set(0.82, 0.76, 0.82); }

  let phase = 0, gait = 0;
  p.animate = (dt, speed, t) => {
    gait += (Math.min(1, speed / 3) - gait) * Math.min(1, dt * 10);
    phase += dt * (3.6 + speed * 1.55);
    const s = Math.sin(phase), run = Math.max(0, Math.min(1, (speed - 3.4) / 2.4));
    const stride = gait * (0.55 + run * 0.4);
    p.legL.root.rotation.x = -s * stride;
    p.legR.root.rotation.x = s * stride;
    p.legL.joint.rotation.x = gait * (0.18 + Math.max(0, Math.cos(phase)) * (0.8 + run * 0.7));
    p.legR.joint.rotation.x = gait * (0.18 + Math.max(0, -Math.cos(phase)) * (0.8 + run * 0.7));
    p.armL.root.rotation.x = s * stride * 0.9;
    p.armR.root.rotation.x = -s * stride * 0.9;
    p.armL.joint.rotation.x = p.armR.joint.rotation.x = -0.25 - gait * (0.25 + run * 0.95);
    p.armL.root.rotation.z = 0.14; p.armR.root.rotation.z = -0.14;
    p.chest.rotation.x = gait * (0.05 + run * 0.17);
    p.chest.rotation.y = s * 0.09 * gait;
    p.hips.position.y = 0.85 + Math.abs(Math.cos(phase)) * 0.035 * gait - 0.02 * gait;
    p.head.rotation.y = Math.sin(t * 0.6) * 0.12 * (1 - gait);
  };
  return p;
}
