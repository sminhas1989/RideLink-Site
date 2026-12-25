// Tools for the night characters: ridged armor plates, moving cloth, and parts
// that melt into one mesh per material so detailed models stay fast.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { drawn } from './kit.js';

const worn = (base, marks, count) => {
  const map = drawn(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = Math.random() * w, y = Math.random() * h, r = 15 + Math.random() * 80, s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${marks},${Math.random() * 0.3})`); s.addColorStop(1, `rgba(${marks},0)`); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < count; i++) { g.strokeStyle = Math.random() < 0.6 ? `rgba(${marks},${0.2 + Math.random() * 0.5})` : `rgba(255,255,255,${Math.random() * 0.25})`; g.lineWidth = 0.6 + Math.random() * 1.8; const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6.3, l = 8 + Math.random() * 60; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
};
const surfaced = (map, bump, look) => new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: bump, ...look });
const lit = (r, g, b) => { const m = new THREE.MeshBasicMaterial(); m.color.setRGB(r, g, b); return m; };

let shelf = null;
export function materials() {
  if (shelf) return shelf;
  const leather = worn('#ffffff', '20,4,8', 260);
  shelf = {
    ivory: surfaced(worn('#e6e4e0', '60,58,62', 60), 0.5, { color: 0xa9aab0, metalness: 0.4, roughness: 0.36 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xa5803f, metalness: 1, roughness: 0.3 }),
    silver: surfaced(worn('#b9bbc2', '30,30,36', 160), 1.4, { color: 0xc9cad2, metalness: 0.6, roughness: 0.34 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1b1c22, metalness: 0.85, roughness: 0.38 }),
    coat: surfaced(leather, 2.2, { color: 0x7c0f1b, metalness: 0.05, roughness: 0.55, side: THREE.DoubleSide }),
    hide: surfaced(leather, 2, { color: 0x22232a, metalness: 0.1, roughness: 0.46 }),
    grip: surfaced(leather, 2, { color: 0x4a1216, metalness: 0, roughness: 0.6 }),
    skin: new THREE.MeshStandardMaterial({ color: 0x8a5a40, metalness: 0, roughness: 0.6 }),
    torn: surfaced(leather, 1.5, { color: 0x6a0e18, metalness: 0, roughness: 0.8, side: THREE.DoubleSide }),
    tornBlack: surfaced(leather, 1.5, { color: 0x24242c, metalness: 0, roughness: 0.8, side: THREE.DoubleSide }),
    core: lit(3.2, 0.03, 0.05), ember: lit(1.7, 0.02, 0.03), halo: lit(3, 1.75, 0.7),
  };
  return shelf;
}

// A closed outline of [x, y] points. A third value marks a curve handle instead of a corner.
function trace(outline) {
  const s = new THREE.Shape(), n = outline.length;
  s.moveTo(outline[0][0], outline[0][1]);
  for (let i = 1; i <= n; i++) {
    const p = outline[i % n];
    if (p[2]) { const q = outline[(i + 1) % n]; s.quadraticCurveTo(p[0], p[1], q[0], q[1]); i++; } else s.lineTo(p[0], p[1]);
  }
  const points = s.getPoints(6);
  if (points[0].distanceTo(points.at(-1)) < 1e-5) points.pop();
  return THREE.ShapeUtils.area(points) < 0 ? points.reverse() : points;
}

// A plate that swells up to a sharp ridge, with a separate rim for the metal edge.
export function platework(outline, height, { ridge, bend = 0, rim = 0.085, crisp = false } = {}) {
  const points = trace(outline), n = points.length;
  const middle = points.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(n);
  let [a, b] = ridge ? ridge.map(([x, y]) => new THREE.Vector2(x, y)) : [points.reduce((m, p) => (p.y > m.y ? p : m)), points.reduce((m, p) => (p.y < m.y ? p : m))].map((p) => p.clone().lerp(middle, 0.35));
  const along = b.clone().sub(a), size = along.lengthSq() || 1;
  const spine = points.map((p) => a.clone().addScaledVector(along, Math.max(0, Math.min(1, p.clone().sub(a).dot(along) / size))));
  const build = (levels) => {
    const position = [], uv = [], index = [];
    levels.forEach(([u, z]) => points.forEach((p, i) => { const q = p.clone().lerp(spine[i], u); position.push(q.x, q.y, z * height - bend * q.x * q.x); uv.push(q.x * 1.7, q.y * 1.7); }));
    for (let l = 0; l < levels.length - 1; l++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = l * n, m = k + n; index.push(k + i, k + j, m + i, k + j, m + j, m + i); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
    const made = crisp ? g.toNonIndexed() : g; made.computeVertexNormals();
    return made;
  };
  return { rim: build([[0.1, -0.35], [0, -0.1], [0, 0.12], [rim, 0.32]]), plate: build([[rim, 0.26], [rim + 0.05, 0.42], [0.55, 0.78], [1, 1]]) };
}

export function surface(nu, nv, f) {
  const position = [], uv = [], index = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { position.push(...f(i / nu, j / nv)); uv.push((i / nu) * 2, (j / nv) * 2); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; index.push(a, c, a + 1, c, c + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// Cloth: f(u, v, time, wind) gives each point, every frame.
export function flow(parent, material, nu, nv, f) {
  const geometry = surface(nu, nv, (u, v) => f(u, v, 0, 0)), p = geometry.attributes.position, mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh);
  return (t, wind = 0) => {
    let k = 0;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.setXYZ(k++, ...f(i / nu, j / nv, t, wind));
    p.needsUpdate = true; geometry.computeVertexNormals();
  };
}

// A cloth or leather tube with creases, hanging down from y = 0.
export const wrinkled = (r1, r2, length, creases = 1, seed = 0) => surface(20, 14, (u, v) => {
  const a = -u * Math.PI * 2, r = r1 + (r2 - r1) * v + creases * 0.006 * (Math.sin(v * 26 + Math.sin(a * 2 + seed) * 2.4) + 0.6 * Math.sin(v * 47 + a * 3 + seed));
  return [Math.cos(a) * r, -v * length, Math.sin(a) * r];
});
export const rod = (r1, r2, length, sides = 12) => new THREE.CylinderGeometry(r1, r2, length, sides).translate(0, -length / 2, 0);
export const cord = (points, r, segments = 16) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), segments, r, 6);
export const flatShape = (outline, depth, bevel = 0.006) => new THREE.ExtrudeGeometry(new THREE.Shape(trace(outline)), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 });

// Joins everything in the room that never moves into one mesh per material.
export function settle(scene, moving) {
  const skip = new Set(moving), piles = new Map();
  scene.updateMatrixWorld(true);
  const visit = (o) => {
    if (skip.has(o)) return;
    if (o.isMesh && !o.isInstancedMesh && !o.material.transparent) {
      const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}`;
      if (!piles.has(key)) piles.set(key, []);
      piles.get(key).push(o);
    }
    o.children.forEach(visit);
  };
  visit(scene);
  piles.forEach((list) => {
    if (list.length < 2) return;
    const joined = new THREE.Mesh(mergeGeometries(list.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      Object.keys(g.attributes).forEach((name) => { if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name); });
      g.clearGroups();
      return g.applyMatrix4(o.matrixWorld);
    })), list[0].material);
    joined.castShadow = list[0].castShadow; joined.receiveShadow = list[0].receiveShadow;
    list.forEach((o) => o.removeFromParent());
    scene.add(joined);
  });
}

// A rigid piece of a character. Everything put in it becomes one mesh per material.
export class Part {
  constructor(parent, x = 0, y = 0, z = 0, flip = false) { this.group = new THREE.Group(); this.group.position.set(x, y, z); parent.add(this.group); this.flip = flip; this.bins = new Map(); }
  put(material, geometry, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, twin = false } = {}) {
    const scale = Array.isArray(size) ? size : [size, size, size];
    const matrix = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...scale));
    for (const mirrored of twin ? [false, true] : [this.flip]) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
      g.applyMatrix4(matrix);
      if (mirrored) {
        for (const name of ['position', 'normal']) { const a = g.attributes[name]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); }
        for (const name of ['position', 'normal', 'uv']) { const { array, itemSize: s } = g.attributes[name]; for (let i = 0; i < array.length; i += s * 3) for (let k = 0; k < s; k++) { const v = array[i + s + k]; array[i + s + k] = array[i + s * 2 + k]; array[i + s * 2 + k] = v; } }
      }
      if (!this.bins.has(material)) this.bins.set(material, []);
      this.bins.get(material).push(g);
    }
    return this;
  }
  armor(outline, height, { plate, rim, ridge, bend, edge, crisp, ...place } = {}) {
    const m = materials(), made = platework(outline, height, { ridge, bend, crisp, rim: edge });
    return this.put(plate || m.ivory, made.plate, place).put(rim || m.gold, made.rim, place);
  }
  bake() {
    this.bins.forEach((list, material) => {
      list.forEach((g) => Object.keys(g.attributes).forEach((name) => { if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name); }));
      const mesh = new THREE.Mesh(mergeGeometries(list.map((g) => { g.clearGroups(); return g; })), material);
      mesh.castShadow = mesh.receiveShadow = !material.isMeshBasicMaterial;
      this.group.add(mesh);
    });
    this.bins.clear();
    return this;
  }
}
