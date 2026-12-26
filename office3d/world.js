// The office: one unit is one metre, x runs east and z runs south.
import * as THREE from 'three';
import { LIME, NIGHT, add, box, drawn, glow, toon } from './kit.js';
import { buildHall } from './night.js';
import { settle } from './forge.js';
import { makeBike } from './people.js';

export const BOUNDS = { x1: 1, x2: 26, z1: 1.5, z2: 17 };
export const DESKS = {
  'mobile-dev': [4.5, 5], 'backend-dev': [10.5, 5], 'qa-tester': [16.5, 5],
  'code-reviewer': [4.5, 10], marketing: [10.5, 10], support: [16.5, 10], operations: [23.5, 5.4], scout: [23.5, 9.2],
};
const HEIGHT = NIGHT ? 7 : 4;

const planks = () => {
  const texture = drawn(1024, 1024, (g, w, h) => {
    const row = h / 8;
    for (let r = 0; r < 8; r++) for (let c = -1; c < 3; c++) {
      const x = c * 384 + ((r * 157) % 384), tone = ['#e2cdb0', '#dcc5a5', '#e7d4ba', '#d8bf9d'][(r * 3 + c * 5 + 8) % 4];
      g.fillStyle = tone; g.fillRect(x, r * row, 384, row);
      g.strokeStyle = 'rgba(140,100,60,.14)'; g.lineWidth = 2;
      for (let i = 0; i < 5; i++) { const y = r * row + 14 + i * 24; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 120, y + 9, x + 250, y - 9, x + 384, y + 3); g.stroke(); }
      g.strokeStyle = 'rgba(150,115,80,.5)'; g.lineWidth = 3; g.strokeRect(x, r * row, 384, row);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
};

// Houston on a clear day, seen through the windows.
const skyline = () => drawn(2048, 512, (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  [[0, '#2f86e8'], [0.5, '#7cc0fa'], [0.8, '#c9e9ff'], [0.95, '#eef8ff']].forEach(([a, c]) => sky.addColorStop(a, c));
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.85)';
  [[260, 120, 120], [420, 96, 80], [980, 150, 150], [1180, 128, 90], [1700, 100, 130]].forEach(([x, y, r]) => { for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(x + (i - 2) * r * 0.45, y + Math.abs(i - 2) * 9, r * 0.42, r * 0.17, 0, 0, 7); g.fill(); } });
  for (const [layer, color, tall] of [[0, '#a9cdec', 0.36], [1, '#6f9fcb', 0.52]]) {
    for (let i = 0, x = -20; x < w; i++) {
      const bw = 44 + ((i * 37 + layer * 19) % 60), middle = Math.max(0, 1 - Math.abs(x - 1080) / 760), bh = h * (0.1 + tall * middle * (0.55 + ((i * 53) % 45) / 100));
      g.fillStyle = color; g.fillRect(x, h * 0.93 - bh, bw, bh + 60);
      if (i % 4 === 1 && middle > 0.4) { g.beginPath(); g.moveTo(x, h * 0.93 - bh); g.lineTo(x + bw, h * 0.93 - bh - 28); g.lineTo(x + bw, h * 0.93 - bh); g.fill(); }
      if (layer) { g.fillStyle = 'rgba(235,248,255,.8)'; for (let y = h * 0.93 - bh + 14; y < h * 0.9; y += 17) for (let k = 8; k < bw - 8; k += 13) if ((i * 7 + y * 3 + k) % 5 < 2) g.fillRect(x + k, y, 6, 8); }
      x += bw + 5;
    }
  }
  g.fillStyle = '#5d8a56'; g.fillRect(0, h * 0.92, w, h);
  g.fillStyle = '#6fa065'; for (let x = 0; x < w; x += 46) { g.beginPath(); g.arc(x, h * 0.935, 30, 0, 7); g.fill(); }
});

const LAND = ['..####....#..........####...........', '.########.##...####.##############..', '.#########....####################..', '..#######......##################...', '...#####.......#################.#..', '...####.......#####.###########.....', '....###.......########.#######......', '.....###......#######..##..###......', '.......##.....#######...#...##.#....', '.......####....#####........#####...', '.......#####....####.........###....', '........####....###..........####...', '........###......##.........######..', '.......###.......#..........#####...', '.......##......................##...', '.......#............................'];

export function buildWorld(scene) {
  const solids = [], ticks = [], things = [];
  const solid = (x, z, w, d) => solids.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2 });
  const thing = (id, x, z, reach = 1.5) => things.push({ id, x, z, reach });
  const either = (day, night, look) => (NIGHT ? toon(night, undefined, look) : toon(day));
  const wood = either(0xf0ddc3, 0x4a2415, { roughness: 0.28 }), woodDark = either(0x4a5261, 0x20120c, { roughness: 0.4 }), metal = either(0x39414d, 0x24262b, { roughness: 0.35, metalness: 0.9 }), white = either(0xf4f1ea, 0x99958c), cream = either(0xffffff, 0x2e1610, { roughness: 0.35 }), limeGlow = glow(LIME), black = either(0x2a2f38, 0x0e0f12, { roughness: 0.35 });

  // ---------- Shell ----------
  const flat = (w, h, material, x, y, z, rx = 0, ry = 0) => { const m = add(scene, new THREE.PlaneGeometry(w, h), material, x, y, z, false); m.rotation.set(rx, ry, 0); return m; };
  const wide = BOUNDS.x2 - BOUNDS.x1, deep = BOUNDS.z2 - BOUNDS.z1, midZ = (BOUNDS.z1 + BOUNDS.z2) / 2;
  const tiles = drawn(256, 256, (g, w, h) => { g.fillStyle = '#7d8896'; g.fillRect(0, 0, w, h); g.fillStyle = '#87929f'; g.fillRect(4, 4, w - 8, h - 8); });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(6, deep);
  flat(6, deep, toon(NIGHT ? 0x5a5f6c : 0xffffff, { map: tiles }, { roughness: 0.32 }), 23, 0, midZ, -Math.PI / 2);
  // Walls face inward only, so the camera can look in from outside.
  const wall = toon(0xf3f5f8), accent = either(0x46536b, 0x1a1b20, { roughness: 0.4, metalness: 0.6 });
  const hall = NIGHT ? buildHall(scene, { B: BOUNDS, HEIGHT, ticks }) : null;
  if (!NIGHT) {
    const boards = planks(); boards.repeat.set(5, 4);
    flat(19, deep, toon(0xffffff, { map: boards }), 10.5, 0, midZ, -Math.PI / 2);
    flat(19, HEIGHT, wall, 10.5, HEIGHT / 2, BOUNDS.z1);
    flat(6, HEIGHT, accent, 23, HEIGHT / 2, BOUNDS.z1);
    flat(wide, HEIGHT, wall, 13.5, HEIGHT / 2, BOUNDS.z2, 0, Math.PI);
    flat(deep, HEIGHT, wall, BOUNDS.x1, HEIGHT / 2, midZ, 0, Math.PI / 2);
    flat(deep, HEIGHT, accent, BOUNDS.x2, HEIGHT / 2, midZ, 0, -Math.PI / 2);
    flat(wide, deep, toon(0xe9edf3), 13.5, HEIGHT, midZ, Math.PI / 2);
    for (const [w, x, z, ry] of [[wide, 13.5, BOUNDS.z1 + 0.02, 0], [deep, BOUNDS.x1 + 0.02, midZ, Math.PI / 2], [deep, BOUNDS.x2 - 0.02, midZ, -Math.PI / 2]]) {
      flat(w, 0.16, woodDark, x, 0.08, z, 0, ry);
      flat(w, 0.05, limeGlow, x, HEIGHT - 0.35, z, 0, ry);
    }
    for (let x = 3; x < 26; x += 4) { const beam = box(scene, 0.18, 0.2, deep, woodDark, x, HEIGHT - 0.1, midZ, 0.03); beam.castShadow = false; }

    // Windows on the west wall and one by the coffee
    const view = skyline();
    const windowAt = (x, z, w, ry, from, part) => {
      const map = view.clone(); map.offset.x = from; map.repeat.x = part; map.needsUpdate = true;
      const group = new THREE.Group(); group.position.set(x, 1.95, z); group.rotation.y = ry; scene.add(group);
      const pane = add(group, new THREE.PlaneGeometry(w, 2.3), new THREE.MeshBasicMaterial({ map, toneMapped: false }), 0, 0, 0.03, false); pane.receiveShadow = false;
      for (const [bw, bh, bx, by] of [[w + 0.2, 0.12, 0, 1.18], [w + 0.2, 0.14, 0, -1.18], [0.12, 2.4, -w / 2, 0], [0.12, 2.4, w / 2, 0], [0.07, 2.3, -w / 6, 0], [0.07, 2.3, w / 6, 0]]) box(group, bw, bh, 0.1, white, bx, by, 0.05, 0.02).castShadow = false;
    };
    windowAt(BOUNDS.x1, 5, 4.6, Math.PI / 2, 0.05, 0.3);
    windowAt(BOUNDS.x1, 11.4, 5.4, Math.PI / 2, 0.36, 0.34);
    windowAt(15.3, BOUNDS.z1, 2.6, 0, 0.6, 0.2);
  }

  // Glass partition to the server room and garage, with two doorways
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false });
  for (const [z1, z2] of [[1.5, 7], [9, 13], [15, 17]]) {
    const d = z2 - z1, z = (z1 + z2) / 2;
    box(scene, 0.14, 0.85, d, accent, 20, 0.425, z, 0.02);
    const pane = add(scene, new THREE.BoxGeometry(0.04, 1.9, d), glass, 20, 1.8, z, false); pane.receiveShadow = false;
    box(scene, 0.12, 0.1, d, metal, 20, 2.8, z, 0.02);
    for (const end of [z1, z2]) box(scene, 0.13, 2.85, 0.1, metal, 20, 1.42, end, 0.02);
    solid(20, z, 0.2, d);
  }

  // ---------- Desks ----------
  const code = drawn(256, 160, (g, w, h) => { g.fillStyle = '#142029'; g.fillRect(0, 0, w, h); ['#8cff00', '#4fc3ff', '#ff6fc0', '#ffb020'].forEach((c, i) => { g.fillStyle = c; for (let k = 0; k < 3; k++) g.fillRect(18 + ((i + k) % 3) * 16, 18 + (i + k * 4) * 11, 50 + ((i * 47 + k * 31) % 110), 5); }); });
  const mug = (parent, x, z, color) => { add(parent, new THREE.CylinderGeometry(0.045, 0.04, 0.1, 16), toon(color), x, 0.83, z); add(parent, new THREE.TorusGeometry(0.03, 0.009, 6, 14), toon(color), x + 0.05, 0.83, z); };
  const colors = { 'mobile-dev': 0x2f8fff, 'backend-dev': 0xb06bff, 'qa-tester': 0xffb020, 'code-reviewer': 0xff5a5a, marketing: 0xff6fc0, operations: 0x5fc400, scout: 0x1fc7bd, support: 0x9aa4b0 };
  for (const [id, [x, z]] of Object.entries(DESKS)) {
    const desk = new THREE.Group(); desk.position.set(x, 0, z); scene.add(desk);
    box(desk, 2.5, 0.07, 0.95, wood, 0, 0.75, 0, 0.03);
    box(desk, 2.36, 0.5, 0.05, cream, 0, 0.44, 0.4, 0.02);
    box(desk, 2.36, 0.045, 0.02, toon(colors[id]), 0, 0.62, 0.43, 0.009);
    for (const side of [-1, 1]) box(desk, 0.07, 0.72, 0.82, woodDark, side * 1.18, 0.36, 0, 0.02);
    // Laptop, turned so you see its lid
    box(desk, 0.44, 0.02, 0.3, metal, 0.02, 0.795, -0.17, 0.009);
    const lid = new THREE.Group(); lid.position.set(0.02, 0.8, -0.02); lid.rotation.x = 0.28; desk.add(lid);
    box(lid, 0.44, 0.29, 0.016, toon(0xc9d0d8), 0, 0.145, 0, 0.007);
    add(lid, new THREE.CircleGeometry(0.03, 20), id === 'support' ? metal : limeGlow, 0, 0.15, 0.0095, false);
    // Side monitor
    const monitor = new THREE.Group(); monitor.position.set(-0.82, 0.78, -0.1); monitor.rotation.y = 2.55; desk.add(monitor);
    box(monitor, 0.62, 0.4, 0.035, black, 0, 0.36, 0, 0.015); box(monitor, 0.05, 0.2, 0.04, black, 0, 0.1, -0.02, 0.015); box(monitor, 0.24, 0.02, 0.16, black, 0, 0.012, 0, 0.009);
    if (id !== 'support') add(monitor, new THREE.PlaneGeometry(0.57, 0.35), new THREE.MeshBasicMaterial({ map: code, toneMapped: false }), 0, 0.36, 0.019, false);
    mug(desk, 0.62, 0.12, colors[id]);
    const papers = box(desk, 0.24, 0.012, 0.32, white, 0.92, 0.795, -0.02, 0.005); papers.rotation.y = 0.25;
    if (id === 'support') {
      const sign = drawn(256, 96, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#23272f'; g.font = '700 40px sans-serif'; g.textAlign = 'center'; g.fillText('RESERVED', w / 2, 62); });
      const card = add(desk, new THREE.PlaneGeometry(0.4, 0.15), toon(0xffffff, { map: sign, side: THREE.DoubleSide }), 0.5, 0.87, 0.3); card.rotation.x = -0.25;
    }
    // Chair. The night crew stands, crouches or hovers instead.
    if (!NIGHT || id === 'support') {
      const chair = new THREE.Group(); chair.position.set(0, 0, -1); desk.add(chair);
      box(chair, 0.5, 0.09, 0.48, black, 0, 0.43, 0, 0.04); const back = box(chair, 0.46, 0.55, 0.07, toon(colors[id]), 0, 0.78, -0.25, 0.034); back.rotation.x = -0.1;
      add(chair, new THREE.CylinderGeometry(0.03, 0.03, 0.34, 10), metal, 0, 0.22, 0); for (let i = 0; i < 5; i++) { const foot = box(chair, 0.3, 0.035, 0.05, metal, Math.cos(i * 1.257) * 0.14, 0.05, Math.sin(i * 1.257) * 0.14, 0.014); foot.rotation.y = -i * 1.257; }
    }
    solid(x, z - (NIGHT ? 0.45 : 0.35), 2.5, NIGHT ? 1.95 : 1.75);
    // Lamp above. At night the candles do this job.
    if (NIGHT) continue;
    add(scene, new THREE.CylinderGeometry(0.008, 0.008, 1, 6), black, x, HEIGHT - 0.6, z, false);
    add(scene, new THREE.CylinderGeometry(0.07, 0.24, 0.2, 24, 1, true), toon(0x2f3742, { side: THREE.DoubleSide }), x, HEIGHT - 1.18, z, false);
    add(scene, new THREE.SphereGeometry(0.075, 16, 12), glow(0xfff0c8), x, HEIGHT - 1.25, z, false);
  }
  thing('support', 16.5, 10.2, 1.6);

  // ---------- Your desk ----------
  const boss = new THREE.Group(); boss.position.set(4.8, 0, 14.6); scene.add(boss);
  box(boss, 3.2, 0.09, 1.1, black, 0, 0.78, 0, 0.04); box(boss, 3, 0.62, 0.06, metal, 0, 0.42, 0.45, 0.02); box(boss, 3, 0.03, 0.02, limeGlow, 0, 0.7, 0.485, 0.009);
  for (const side of [-1, 1]) box(boss, 0.09, 0.74, 0.95, metal, side * 1.5, 0.37, 0, 0.03);
  const chart = drawn(384, 224, (g, w, h) => { g.fillStyle = '#0f1a14'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8cff00'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); [[24, 188], [90, 172], [150, 150], [210, 118], [280, 80], [356, 34]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.fillStyle = 'rgba(140,255,0,.18)'; g.lineTo(356, 200); g.lineTo(24, 200); g.fill(); });
  for (const [x, turn] of [[-0.55, 0.2], [0.55, -0.2]]) { const m = new THREE.Group(); m.position.set(x, 0.82, -0.2); m.rotation.y = turn; boss.add(m); box(m, 0.95, 0.56, 0.04, black, 0, 0.44, 0, 0.018); box(m, 0.06, 0.2, 0.05, black, 0, 0.1, -0.02, 0.018); box(m, 0.3, 0.02, 0.2, black, 0, 0.01, 0, 0.009); add(m, new THREE.PlaneGeometry(0.89, 0.5), new THREE.MeshBasicMaterial({ map: chart, toneMapped: false }), 0, 0.44, 0.0215, false); }
  box(boss, 0.5, 0.02, 0.17, toon(0x4b525e), 0, 0.835, 0.25, 0.009); mug(boss, 1.25, 0.2, LIME);
  solid(4.8, 14.6, 3.2, 1.1); thing('mydesk', 4.8, 15, 1.7);

  // ---------- Boards ----------
  const boardAt = (x, texture, id) => { box(scene, 3.5, 1.9, 0.07, woodDark, x, 1.95, BOUNDS.z1 + 0.05, 0.03); add(scene, new THREE.PlaneGeometry(3.32, 1.72), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }), x, 1.95, BOUNDS.z1 + 0.09, false); thing(id, x, 1.6, 2); };
  boardAt(4.6, drawn(1024, 530, (g, w, h) => {
    g.fillStyle = '#0c1410'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    for (const [color, width, dash] of [['#8cff00', 78, []], ['#333b45', 66, []], ['#f5f6f8', 5, [26, 24]]]) { g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash); g.beginPath(); g.moveTo(40, 470); g.bezierCurveTo(420, 500, 420, 300, 200, 270); g.bezierCurveTo(10, 220, 420, 130, 640, 230); g.bezierCurveTo(850, 330, 820, 120, 990, 90); g.stroke(); }
    g.setLineDash([]); g.font = 'italic 900 74px Arial'; g.fillStyle = '#fff'; g.fillText('THE ROAD AHEAD', 60, 98);
    for (const [x, y] of [[300, 415], [330, 196], [716, 262], [880, 150]]) { g.fillStyle = '#8cff00'; g.beginPath(); g.arc(x, y, 25, 0, 7); g.fill(); g.strokeStyle = '#0c1410'; g.lineWidth = 7; g.stroke(); }
  }), 'roadmap');
  const map = drawn(1024, 530, (g, w, h, on = 0) => {
    g.fillStyle = '#0d2438'; g.fillRect(0, 0, w, h);
    LAND.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') { g.fillStyle = '#3f7d63'; g.beginPath(); g.arc(28 + x * 27.6, 60 + y * 27.5, 10.5, 0, 7); g.fill(); } }));
    for (const [x, y] of [[5.4, 5.6], [28.6, 9.1], [29.4, 9.8], [30.4, 9.6]]) { g.fillStyle = on ? 'rgba(140,255,0,.32)' : 'rgba(140,255,0,.14)'; g.beginPath(); g.arc(28 + x * 27.6, 60 + y * 27.5, 27, 0, 7); g.fill(); g.fillStyle = '#8cff00'; g.beginPath(); g.arc(28 + x * 27.6, 60 + y * 27.5, 11, 0, 7); g.fill(); }
  });
  boardAt(10.4, map, 'worldmap');
  let beat = 0; ticks.push((t) => { const on = Math.floor(t * 1.4) % 2; if (on !== beat) { beat = on; map.repaint(on); } });

  // ---------- Rug, couch, plants, coffee ----------
  const rug = new THREE.TextureLoader().load(new URL('./banner.jpg', import.meta.url).href); rug.colorSpace = THREE.SRGBColorSpace; rug.anisotropy = 16;
  flat(7.3, 1.87, limeGlow, 11, 0.01, 13.1, -Math.PI / 2); flat(7.2, 1.77, toon(NIGHT ? 0x6a6a6a : 0xffffff, { map: rug }, { roughness: 1, metalness: 0, envMapIntensity: 0.2, emissive: 0xffffff, emissiveMap: rug, emissiveIntensity: 0.5 }), 11, 0.016, 13.1, -Math.PI / 2);
  const couch = new THREE.Group(); couch.position.set(16.2, 0, 15.6); couch.rotation.y = Math.PI; scene.add(couch);
  const blue = either(0x3f7fcf, 0x5e1018, { roughness: 0.36 }), deepBlue = either(0x2f62a6, 0x43090f, { roughness: 0.36 });
  box(couch, 2.7, 0.36, 1, deepBlue, 0, 0.27, 0, 0.09); box(couch, 2.7, 0.72, 0.28, deepBlue, 0, 0.6, -0.4, 0.12); for (const s of [-1, 1]) { box(couch, 0.28, 0.58, 1, deepBlue, s * 1.3, 0.42, 0, 0.12); box(couch, 1.1, 0.2, 0.74, blue, s * 0.57, 0.5, 0.08, 0.08); box(couch, 0.42, 0.4, 0.16, toon(s > 0 ? LIME : 0xf4f1ea), s * 0.85, 0.77, -0.18, 0.07).rotation.set(-0.3, s * -0.2, s * 0.12); }
  solid(16.2, 15.6, 2.9, 1.1); thing('couch', 16.2, 15.2, 1.8);
  const plant = (x, z, size = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(size); scene.add(g);
    add(g, new THREE.CylinderGeometry(0.24, 0.18, 0.42, 20), white, 0, 0.21, 0); add(g, new THREE.CylinderGeometry(0.215, 0.215, 0.03, 20), woodDark, 0, 0.415, 0);
    for (let i = 0; i < 13; i++) { const a = i * 2.4, tilt = 0.22 + (i / 13) * 0.85, leaf = new THREE.Group(); leaf.position.y = 0.42; leaf.rotation.set(0, a, 0); g.add(leaf); const blade = add(leaf, new THREE.SphereGeometry(0.1, 10, 8), toon(i % 3 ? 0x4c9a4f : 0x74bd5f), 0, 0.36 * Math.cos(tilt) + 0.08, 0.4 * Math.sin(tilt)); blade.scale.set(0.95, 3.9 - tilt, 0.28); blade.rotation.x = tilt; }
    solid(x, z, 0.44, 0.44); thing('plant', x, z, 1.1);
  };
  plant(1.7, 2.3, 1.25); plant(1.7, 16.2, 1.2); plant(18.9, 16.2, 1.1); plant(25.2, 9.6, 1.1); plant(7.4, 2.1); plant(13.4, 2.1);
  const bar = new THREE.Group(); bar.position.set(18.3, 0, 2.15); scene.add(bar);
  box(bar, 2.4, 0.92, 0.7, cream, 0, 0.46, 0, 0.03); box(bar, 2.5, 0.07, 0.8, wood, 0, 0.95, 0, 0.03); box(bar, 0.5, 0.58, 0.44, toon(0xd8403a), -0.35, 1.28, -0.05, 0.06); box(bar, 0.36, 0.2, 0.05, black, -0.35, 1.36, 0.18, 0.02); box(bar, 0.4, 0.05, 0.3, metal, -0.35, 1.02, 0.13, 0.02); add(bar, new THREE.CylinderGeometry(0.045, 0.036, 0.09, 14), white, -0.35, 1.09, 0.15); add(bar, new THREE.CircleGeometry(0.02, 14), limeGlow, -0.2, 1.47, 0.176, false);
  for (let i = 0; i < 4; i++) add(bar, new THREE.CylinderGeometry(0.05, 0.042, 0.1, 14), toon([LIME, 0xf4f1ea, 0x4fc3ff, 0xffb020][i]), 0.35 + i * 0.17, 1.04, 0.02);
  solid(18.3, 2.1, 2.5, 0.9); thing('coffee', 18.1, 2.4, 1.7);

  // ---------- Server room ----------
  const leds = drawn(128, 384, (g, w, h, t = 0) => { g.fillStyle = '#161c24'; g.fillRect(0, 0, w, h); for (let r = 0; r < 12; r++) { g.fillStyle = '#232c38'; g.fillRect(8, 8 + r * 31, w - 16, 25); for (let i = 0; i < 6; i++) { const on = Math.sin(t * (2 + ((r * 7 + i * 3) % 5)) + r * 2 + i) > 0; g.fillStyle = on ? (i % 3 ? '#8cff00' : '#4fc3ff') : '#2f3d33'; g.fillRect(17 + i * 16, 16 + r * 31, 9, 8); } } });
  const ledFace = new THREE.MeshBasicMaterial({ map: leds, toneMapped: false });
  for (const x of [21.2, 22.1, 24.6, 25.4]) { box(scene, 0.78, 2.25, 0.7, black, x, 1.125, 1.95, 0.03); add(scene, new THREE.PlaneGeometry(0.66, 2.05), ledFace, x, 1.13, 2.31, false); }
  solid(21.6, 1.95, 1.75, 0.8); solid(25, 1.95, 1.7, 0.8); thing('servers', 21.7, 2.3, 1.6); thing('servers', 25, 2.3, 1.6);
  let shown = 0; ticks.push((t) => { if (t - shown > 0.28) { shown = t; leds.repaint(t); } });
  const cool = new THREE.PointLight(0x9dff4a, 5, 6, 1.8); cool.position.set(23.3, 2.2, 3); scene.add(cool);

  // ---------- Garage ----------
  const mat = drawn(512, 320, (g, w, h) => { g.fillStyle = '#2a3039'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8cff00'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); });
  flat(3.4, 2, toon(0xffffff, { map: mat }), 23.2, 0.012, 12.6, -Math.PI / 2);
  const bike = makeBike(); bike.position.set(23.2, 0.015, 12.6); bike.rotation.y = 0.32; bike.scale.setScalar(1.12); scene.add(bike);
  solid(23.2, 12.6, 1.9, 0.9); thing('bike', 23.2, 12.6, 1.9);
  const door = drawn(512, 384, (g, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#a9b3bf' : '#b7c0cb'; g.fillRect(0, i * 64, w, 64); g.fillStyle = '#87929f'; g.fillRect(0, i * 64 + 58, w, 6); } });
  flat(3.8, 2.8, toon(NIGHT ? 0x4a4d57 : 0xffffff, { map: door }, { metalness: 0.7, roughness: 0.4 }), BOUNDS.x2 - 0.03, 1.4, 12.8, 0, -Math.PI / 2);
  box(scene, 0.6, 0.95, 1.5, toon(0xd8403a), 25.6, 0.475, 15.6, 0.03); for (let i = 0; i < 4; i++) box(scene, 0.02, 0.03, 1.2, metal, 25.29, 0.2 + i * 0.21, 15.6, 0.009); solid(25.6, 15.6, 0.7, 1.6);
  for (const y of [0.1, 0.3]) { const tyre = add(scene, new THREE.TorusGeometry(0.27, 0.095, 12, 28), black, 21, y, 16.3); tyre.rotation.x = Math.PI / 2; } solid(21, 16.3, 0.75, 0.75);

  // Front door
  box(scene, 2.3, 2.6, 0.08, metal, 11, 1.3, BOUNDS.z2 - 0.03, 0.03); for (const s of [-1, 1]) { const leaf = add(scene, new THREE.PlaneGeometry(0.98, 2.35), new THREE.MeshBasicMaterial({ color: NIGHT ? 0x23406e : 0xbfe0f0 }), 11 + s * 0.53, 1.24, BOUNDS.z2 - 0.08, false); leaf.rotation.y = Math.PI; box(scene, 0.04, 0.5, 0.05, limeGlow, 11 + s * 0.1, 1.15, BOUNDS.z2 - 0.12, 0.015); }
  thing('door', 11, 16.8, 1.6);

  // Whatever stands against the south wall, so it can step aside when the camera is behind it.
  const front = scene.children.filter((o) => o.position.z > 15.4 && !o.isLight);
  if (NIGHT) settle(scene, [...front, ...hall.banners, hall.floor, hall.mirror]);
  return { solids, things, front, hall, tick: (t) => ticks.forEach((f) => f(t)) };
}
