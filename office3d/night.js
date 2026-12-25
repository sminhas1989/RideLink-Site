// The night look: a gothic hall in moonlight and candlelight, with real
// reflections, glow, and film-style color.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { add, drawn, toon } from './kit.js';

const random = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
function speckle(g, w, h, amount, seed = 7) {
  const image = g.getImageData(0, 0, w, h), d = image.data, next = random(seed);
  for (let i = 0; i < d.length; i += 4) { const n = (next() - 0.5) * amount; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(image, 0, 0);
}
const tiled = (texture) => { texture.wrapS = texture.wrapT = THREE.RepeatWrapping; return texture; };

const blocks = () => tiled(drawn(1024, 1024, (g, w, h) => {
  const next = random(41), row = h / 6;
  g.fillStyle = '#17181c'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 6; r++) for (let c = -1; c < 4; c++) {
    const v = 74 + next() * 34, x = c * 256 + (r % 2) * 128;
    g.fillStyle = `rgb(${v}, ${v * 1.0}, ${v * 1.06})`; g.fillRect(x + 4, r * row + 4, 248, row - 8);
    g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 4, r * row + 4, 248, 5);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 4, r * row + row - 14, 248, 10);
  }
  for (let i = 0; i < 90; i++) { const r = 20 + next() * 90, x = next() * w, y = next() * h, s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(8,9,14,${0.1 + next() * 0.16})`); s.addColorStop(1, 'rgba(8,9,14,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); }
  speckle(g, w, h, 26);
}));

const marble = () => tiled(drawn(1024, 1024, (g, w, h) => {
  const next = random(97), s = w / 4;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const light = (x + y) % 2; g.save(); g.beginPath(); g.rect(x * s, y * s, s, s); g.clip();
    g.fillStyle = light ? '#5a5a62' : '#1d1e25'; g.fillRect(x * s, y * s, s, s);
    for (let i = 0; i < 9; i++) { g.strokeStyle = light ? `rgba(28,28,38,${0.1 + next() * 0.22})` : `rgba(170,175,195,${0.05 + next() * 0.13})`; g.lineWidth = 1 + next() * 3; let px = x * s + next() * s, py = y * s; g.beginPath(); g.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (next() - 0.4) * 80; py += s / 5; g.lineTo(px, py); } g.stroke(); }
    g.restore(); g.strokeStyle = '#0b0b0f'; g.lineWidth = 4; g.strokeRect(x * s, y * s, s, s);
  }
  speckle(g, w, h, 9);
}));

// Pointed arch, standing on y = 0.
function archShape(w, h) {
  const half = w / 2, spring = h - w * 0.866, s = new THREE.Shape();
  s.moveTo(-half, 0); s.lineTo(half, 0); s.lineTo(half, spring);
  s.absarc(-half, spring, w, 0, Math.PI / 3, false); s.absarc(half, spring, w, (Math.PI * 2) / 3, Math.PI, false);
  s.closePath();
  return s;
}
const stainedGlass = (seed, red) => drawn(512, 1408, (g, w, h) => {
  const next = random(seed), cell = 64;
  const sky = g.createLinearGradient(0, 0, 0, h);
  (red ? [[0, '#3a0508'], [0.4, '#b01420'], [0.62, '#ff5a48'], [1, '#6a0a12']] : [[0, '#16264e'], [0.4, '#3a639e'], [0.62, '#a4c4e6'], [1, '#22396a']]).forEach(([a, c]) => sky.addColorStop(a, c));
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let y = -1; y < h / (cell * 0.9) + 1; y++) for (let x = -1; x < w / cell + 1; x++) {
    const cx = x * cell + (y % 2 ? cell / 2 : 0), cy = y * cell * 0.9, edge = cx < 70 || cx > w - 80, roll = next();
    g.fillStyle = `rgba(${red ? (roll < 0.6 ? '30,0,4' : '255,150,120') : roll < 0.6 ? '6,12,34' : '200,225,255'},${next() * (edge ? 0.75 : 0.42)})`;
    g.beginPath(); g.moveTo(cx, cy - cell * 0.9); g.lineTo(cx + cell / 2, cy); g.lineTo(cx, cy + cell * 0.9); g.lineTo(cx - cell / 2, cy); g.fill();
    g.strokeStyle = '#05060a'; g.lineWidth = 5; g.stroke();
  }
  // Moon behind the glass, then the stone bars
  const m = g.createRadialGradient(256, 560, 30, 256, 560, 260); red ? [[0, 'rgba(255,214,190,.95)'], [0.3, 'rgba(255,110,84,.5)'], [1, 'rgba(255,60,50,0)']].forEach(([q, c]) => m.addColorStop(q, c)) : [[0, 'rgba(240,248,255,.95)'], [0.3, 'rgba(190,222,255,.5)'], [1, 'rgba(150,200,255,0)']].forEach(([q, c]) => m.addColorStop(q, c));
  g.fillStyle = m; g.fillRect(0, 280, w, 560);
  g.strokeStyle = '#07080c'; g.lineWidth = 26; g.beginPath(); g.moveTo(256, 420); g.lineTo(256, h); g.stroke();
  g.lineWidth = 16; for (const y of [700, 1000, 1290]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.lineWidth = 20; g.beginPath(); g.arc(256, 300, 118, 0, 7); g.stroke();
  for (const x of [128, 384]) { g.beginPath(); g.moveTo(x - 128, 640); g.quadraticCurveTo(x - 110, 480, x, 430); g.quadraticCurveTo(x + 110, 480, x + 128, 640); g.stroke(); }
});
const roseGlass = () => drawn(1024, 1024, (g, w) => {
  g.translate(w / 2, w / 2); g.fillStyle = '#05060a'; g.beginPath(); g.arc(0, 0, 512, 0, 7); g.fill();
  const petal = (r1, r2, n, half, colors) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * Math.PI * 2); g.fillStyle = colors[i % colors.length]; g.beginPath(); g.moveTo(0, -r1); g.quadraticCurveTo(half * 1.5, -(r1 + r2) / 2, 0, -r2); g.quadraticCurveTo(-half * 1.5, -(r1 + r2) / 2, 0, -r1); g.fill(); g.restore(); } };
  petal(330, 490, 24, 50, ['#e0202e', '#8a0f1a', '#ff5a40']); petal(130, 335, 12, 70, ['#ff4a3c', '#a01020']);
  g.fillStyle = '#e8f4ff'; g.beginPath(); g.arc(0, 0, 104, 0, 7); g.fill(); g.fillStyle = '#c8142a'; g.beginPath(); g.moveTo(20, -88); g.lineTo(-46, 12); g.lineTo(-6, 12); g.lineTo(-22, 88); g.lineTo(46, -16); g.lineTo(6, -16); g.fill();
  g.setTransform(1, 0, 0, 1, 0, 0);
});

export function buildHall(scene, { B, HEIGHT, ticks }) {
  const wide = 19, deep = B.z2 - B.z1, midZ = (B.z1 + B.z2) / 2, midX = B.x1 + wide / 2;
  const stoneMap = blocks();
  const stone = toon(0xd2d6e6, { map: stoneMap, bumpMap: stoneMap, bumpScale: 3 }, { roughness: 0.82, metalness: 0 });
  const trim = toon(0x565964, undefined, { roughness: 0.7, metalness: 0 }), iron = toon(0x16171b, undefined, { roughness: 0.38, metalness: 0.9 });
  const wall = (w, x, z, ry) => { const geometry = new THREE.PlaneGeometry(w, HEIGHT), uv = geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 4, (uv.getY(i) * HEIGHT) / 3); const m = add(scene, geometry, stone, x, HEIGHT / 2, z, false); m.rotation.y = ry; };
  wall(B.x2 - B.x1, (B.x1 + B.x2) / 2, B.z1, 0); wall(B.x2 - B.x1, (B.x1 + B.x2) / 2, B.z2, Math.PI);
  wall(deep, B.x1, midZ, Math.PI / 2); wall(deep, B.x2, midZ, -Math.PI / 2);
  const roof = add(scene, new THREE.PlaneGeometry(B.x2 - B.x1, deep), toon(0x0d0e13, undefined, { roughness: 1 }), (B.x1 + B.x2) / 2, HEIGHT, midZ, false); roof.rotation.x = Math.PI / 2;

  // Polished floor: a mirror showing faintly through the stone
  const floorMap = marble(); floorMap.repeat.set(wide / 4, deep / 4);
  const floor = add(scene, new THREE.PlaneGeometry(wide, deep), toon(0xffffff, { map: floorMap, transparent: true, opacity: 0.74 }, { roughness: 0.3, metalness: 0.1 }), midX, 0, midZ, false);
  floor.rotation.x = -Math.PI / 2;
  const mirror = new Reflector(new THREE.PlaneGeometry(wide, deep), { textureWidth: 768, textureHeight: 768, multisample: 0, clipBias: 0.002 });
  mirror.position.set(midX, -0.004, midZ); mirror.rotation.x = -Math.PI / 2; scene.add(mirror);

  // Windows, with moonlight falling through them
  const beamMap = drawn(64, 256, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(150,195,255,0)'); d.addColorStop(0.22, 'rgba(150,195,255,.9)'); d.addColorStop(1, 'rgba(150,195,255,0)'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; const a = g.createLinearGradient(0, 0, w, 0); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(0.3, '#000'); a.addColorStop(0.7, '#000'); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; });
  const haze = new THREE.MeshBasicMaterial({ map: beamMap, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const redHaze = haze.clone(); redHaze.color.set(0xff5a4a); redHaze.opacity = 0.13;
  const cold = stainedGlass(11, false), crimson = stainedGlass(29, true);
  const windowAt = (x, z, ry, w, y, h) => {
    const group = new THREE.Group(); group.position.set(x, y, z); group.rotation.y = ry; scene.add(group);
    const shape = archShape(w, h), geometry = new THREE.ShapeGeometry(shape, 14), p = geometry.attributes.position, uv = geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h);
    const material = new THREE.MeshBasicMaterial({ map: ry ? cold : crimson, fog: false }); material.color.setScalar(1.5);
    add(group, geometry, material, 0, 0, 0.03, false);
    const ring = archShape(w + 0.42, h + 0.4), hole = new THREE.Path(); hole.setFromPoints(archShape(w, h).getPoints(14).map((v) => v.add(new THREE.Vector2(0, 0.14)))); ring.holes.push(hole);
    add(group, new THREE.ExtrudeGeometry(ring, { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2 }), trim, 0, -0.14, 0, false);
    for (const [spread, reach] of [[0, 5], [0.5, 6.4]]) {
      const shaft = new THREE.BufferGeometry();
      shaft.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, h * 0.92, 0.2, w / 2, h * 0.92, 0.2, -w * 0.7 + spread, -y, reach, w * 0.9 + spread, -y, reach], 3));
      shaft.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); shaft.setIndex([0, 2, 1, 1, 2, 3]);
      const m = new THREE.Mesh(shaft, ry ? haze : redHaze); m.renderOrder = 3; group.add(m);
    }
  };
  windowAt(7.5, B.z1, 0, 1.45, 0.75, 4.9); windowAt(13.6, B.z1, 0, 1.6, 0.75, 4.9); windowAt(15.9, B.z1, 0, 1.6, 0.75, 4.9);
  for (const z of [4.1, 8.1, 12.1]) windowAt(B.x1, z, Math.PI / 2, 1.7, 0.75, 4.9);
  const rose = add(scene, new THREE.CircleGeometry(1.15, 48), new THREE.MeshBasicMaterial({ map: roseGlass(), fog: false }), 10.4, 4.75, B.z1 + 0.04, false); rose.material.color.setScalar(1.5);
  add(scene, new THREE.TorusGeometry(1.22, 0.12, 12, 48), trim, 10.4, 4.75, B.z1 + 0.05, false);

  // Columns against the walls, and pointed ribs across the roof
  const column = (x, z) => { for (const [r, h, y] of [[0.17, HEIGHT, HEIGHT / 2], [0.27, 0.4, 0.2], [0.23, 0.1, 0.46], [0.26, 0.18, 4.0]]) add(scene, new THREE.CylinderGeometry(r, r * 1.04, h, 18), trim, x, y, z, false); };
  for (const x of [1.25, 6.5, 8.5, 12.45, 14.75, 17.05, 19.8]) column(x, B.z1 + 0.16);
  for (const z of [6.1, 10.1, 14.1]) column(B.x1 + 0.16, z);
  const rib = new THREE.Shape(), rise = HEIGHT - 0.1;
  rib.moveTo(0, 3.7); rib.quadraticCurveTo(1.4, 6.1, wide / 2, rise); rib.quadraticCurveTo(wide - 1.4, 6.1, wide, 3.7); rib.lineTo(wide, 4.3); rib.quadraticCurveTo(wide - 1.6, 6.6, wide / 2, rise + 0.4); rib.quadraticCurveTo(1.6, 6.6, 0, 4.3);
  const ribs = new THREE.ExtrudeGeometry(rib, { depth: 0.26, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 18 });
  for (const z of [2.6, 6, 10, 14]) add(scene, ribs, trim, B.x1, 0, z, false);

  // Red banners with a wheel-and-bolt crest
  const crest = drawn(256, 896, (g, w, h) => {
    g.fillStyle = '#7d0d18'; g.fillRect(0, 0, w, h); speckle(g, w, h, 18);
    g.strokeStyle = '#c99a45'; g.lineWidth = 9; g.strokeRect(16, 16, w - 32, h - 32);
    g.translate(w / 2, 330); g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 76, 0, 7); g.stroke(); g.lineWidth = 5; for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.beginPath(); g.moveTo(0, 18); g.lineTo(0, 74); g.stroke(); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#efe6d2'; g.beginPath(); g.moveTo(148, 210); g.lineTo(84, 344); g.lineTo(122, 344); g.lineTo(106, 452); g.lineTo(172, 312); g.lineTo(134, 312); g.fill();
    g.font = 'italic 900 58px Arial'; g.textAlign = 'center'; g.fillText('RIDE', w / 2, 590); g.fillText('LINK', w / 2, 650);
  });
  const cloth = toon(0xffffff, { map: crest, side: THREE.DoubleSide }, { roughness: 0.85, metalness: 0 }), banners = [];
  const banner = (x, z, ry) => {
    const geometry = new THREE.PlaneGeometry(1, 3.4, 26, 6), m = add(scene, geometry, cloth, x, 3.5, z, false); m.rotation.y = ry;
    const p = geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 17) * 0.05 * (1 - p.getY(i) / 4)); geometry.computeVertexNormals();
    const rod = add(scene, new THREE.CylinderGeometry(0.025, 0.025, 1.2, 10), iron, x, 5.22, z, false); rod.rotation.set(0, ry, Math.PI / 2, 'YXZ'); banners.push(m);
  };
  for (const z of [6.1, 10.1, 14.1]) banner(B.x1 + 0.42, z, Math.PI / 2);
  for (const x of [22.3, 24.3]) banner(x, B.z1 + 0.12, 0);
  ticks.push((t) => banners.forEach((m, i) => { m.rotation.z = Math.sin(t * 0.7 + i) * 0.006; }));

  // Candles
  const candles = [];
  const candle = (x, y, z, size = 1) => candles.push([x, y, z, size]);
  const chandelier = (x, z, y = 3.75) => {
    for (const [r, up] of [[0.85, 0], [0.45, 0.42]]) { const ring = add(scene, new THREE.TorusGeometry(r, 0.03, 8, 40), iron, x, y + up, z, false); ring.rotation.x = Math.PI / 2; const n = r > 0.5 ? 10 : 5; for (let i = 0; i < n; i++) candle(x + Math.cos((i / n) * 6.283) * r, y + up + 0.03, z + Math.sin((i / n) * 6.283) * r); }
    for (let i = 0; i < 3; i++) { const bar = add(scene, new THREE.CylinderGeometry(0.016, 0.016, 1.7, 6), iron, x, y, z, false); bar.rotation.set(0, (i * Math.PI) / 3, Math.PI / 2, 'YXZ'); }
    add(scene, new THREE.CylinderGeometry(0.018, 0.018, HEIGHT - y, 6), iron, x, (HEIGHT + y) / 2, z, false);
  };
  chandelier(7.5, 7.4); chandelier(13.5, 7.4); chandelier(10.6, 12.4, 4.1);
  const stand = (x, z) => { add(scene, new THREE.CylinderGeometry(0.02, 0.03, 1.25, 8), iron, x, 0.63, z); add(scene, new THREE.CylinderGeometry(0.17, 0.2, 0.04, 16), iron, x, 0.02, z); const bar = add(scene, new THREE.CylinderGeometry(0.014, 0.014, 0.5, 6), iron, x, 1.22, z); bar.rotation.z = Math.PI / 2; for (const s of [-0.24, 0, 0.24]) candle(x + s, 1.25, z, 1.1); };
  for (const [x, z] of [[8.5, 2.3], [12.4, 2.3], [6.5, 2.3], [2, 7.4], [2, 13], [18.9, 13.2]]) stand(x, z);
  for (const [x, z] of [[4.5, 5], [10.5, 5], [16.5, 5], [4.5, 10], [10.5, 10], [16.5, 10], [23.5, 5.4]]) { candle(x + 1.05, 0.785, z + 0.22, 1.2); candle(x + 0.95, 0.785, z + 0.31, 0.8); }
  const wax = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.026, 0.13, 10), toon(0xe9d9b4, { emissive: 0x7a3c10, emissiveIntensity: 0.5 }), candles.length);
  const fire = new THREE.MeshBasicMaterial({ fog: false }); fire.color.setRGB(5, 2.3, 0.7);
  const flames = new THREE.InstancedMesh(new THREE.SphereGeometry(0.017, 8, 8), fire, candles.length), place = new THREE.Object3D();
  flames.frustumCulled = wax.frustumCulled = false; scene.add(wax, flames);
  candles.forEach(([x, y, z, s], i) => { place.position.set(x, y + 0.065 * s, z); place.scale.setScalar(s); place.updateMatrix(); wax.setMatrixAt(i, place.matrix); });
  const flicker = (t) => { candles.forEach(([x, y, z, s], i) => { place.position.set(x, y + 0.165 * s, z); place.scale.set(s, s * (2.1 + Math.sin(t * 9 + i * 2.3) * 0.3), s); place.updateMatrix(); flames.setMatrixAt(i, place.matrix); }); flames.instanceMatrix.needsUpdate = true; };
  ticks.push(flicker);

  // Lights
  scene.background = new THREE.Color(0x05070d); scene.fog = new THREE.FogExp2(0x0a1020, 0.022);
  scene.add(new THREE.HemisphereLight(0x5f7fc0, 0x2a1c18, 0.75));
  const warm = [];
  const lamp = (color, power, x, y, z, reach) => { const l = new THREE.PointLight(color, power, reach, 1.7); l.position.set(x, y, z); scene.add(l); return l; };
  for (const [x, z] of [[7.5, 7.4], [13.5, 7.4], [10.6, 12.4]]) warm.push(lamp(0xff9548, 26, x, 3.3, z, 13));
  lamp(0xd01828, 14, 2.2, 1.6, 10.4, 8); lamp(0xd01828, 10, 23, 2.6, 15.2, 8); lamp(0xe6efff, 30, 23.2, 4.2, 12.4, 10);
  ticks.push((t) => warm.forEach((l, i) => { l.intensity = 26 + Math.sin(t * 7 + i * 4) * 1.4 + Math.sin(t * 17 + i) * 0.9; }));
  // Dust in the air
  const next = random(5), dust = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 660 }, (_, i) => (i % 3 === 0 ? B.x1 + next() * wide : i % 3 === 1 ? next() * 5 : B.z1 + next() * deep)), 3));
  const motes = new THREE.Points(dust, new THREE.PointsMaterial({ color: 0xb9d4ff, size: 0.022, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(motes);
  ticks.push((t) => { motes.position.set(Math.sin(t * 0.11) * 0.4, Math.sin(t * 0.17) * 0.25, Math.cos(t * 0.09) * 0.4); });
  return { floor, mirror, banners };
}

const GRADE = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 0.9);                                                    // a little drained
      c *= mix(vec3(0.86, 0.97, 1.2), vec3(1.07, 1.0, 0.9), smoothstep(0.02, 0.6, l)); // cold shadows, warm lights
      vec2 d = vUv - 0.5;
      gl_FragColor = vec4(c * (1.0 - dot(d, d) * 1.05), 1.0);
    }`,
};

export function filmNight(renderer, scene, camera, hall, touch) {
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.2;
  const moon = new THREE.DirectionalLight(0x9cc2ff, 2.6);
  moon.position.set(3, 13, -7); moon.target.position.set(12, 0, 9); moon.castShadow = true; moon.shadow.mapSize.setScalar(touch ? 1536 : 2560);
  Object.assign(moon.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 45 }); moon.shadow.normalBias = 0.035; moon.shadow.bias = -0.0004;
  // Soft light from the camera, so faces and the back print stay readable
  const fill = new THREE.PointLight(0xc9d6ff, 6, 9, 1.2);
  scene.add(moon, moon.target, fill);

  // Surfaces reflect the hall itself
  hall.mirror.visible = false;
  scene.position.set(-10.5, -2.2, -9.5);
  const maker = new THREE.PMREMGenerator(renderer);
  const surroundings = maker.fromScene(scene, 0.02, 0.1, 60).texture;
  scene.position.set(0, 0, 0); scene.environment = surroundings; scene.environmentIntensity = 1.5; maker.dispose();
  hall.mirror.visible = true;

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: touch ? 2 : 4 }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.4, 0.6, 0.6);
  [new RenderPass(scene, camera), bloom, new ShaderPass(GRADE), new OutputPass()].forEach((pass) => composer.addPass(pass));
  return {
    resize(ratio) { composer.setPixelRatio(ratio); composer.setSize(innerWidth, innerHeight); },
    render() { fill.position.copy(camera.position); composer.render(); },
    // Drops the costliest effect still on. Returns false when there is nothing left to drop.
    lighten() {
      if (hall.mirror.visible) { hall.mirror.visible = false; hall.floor.material.opacity = 1; hall.floor.material.transparent = false; hall.floor.material.needsUpdate = true; return true; }
      if (bloom.enabled) { bloom.enabled = false; return true; }
      return false;
    },
  };
}
