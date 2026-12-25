// Shared building blocks: cel-shaded materials, rounded shapes, and drawn textures.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const LIME = 0x8cff00;
// Two looks: 'night' (gothic, lifelike materials) and 'day' (anime, cel-shaded).
export const NIGHT = localStorage.getItem('office_look') !== 'day';

const steps = new THREE.DataTexture(new Uint8Array([96, 96, 232, 255]), 4, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter;
steps.needsUpdate = true;

const toonCache = new Map();
// `night` holds material settings that only apply to the night look.
export function toon(color, extra, night) {
  if (NIGHT) {
    const make = () => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.15, ...extra, ...night });
    if (extra || night) return make();
    if (!toonCache.has(color)) toonCache.set(color, make());
    return toonCache.get(color);
  }
  if (extra) return new THREE.MeshToonMaterial({ color, gradientMap: steps, ...extra });
  if (!toonCache.has(color)) toonCache.set(color, new THREE.MeshToonMaterial({ color, gradientMap: steps }));
  return toonCache.get(color);
}
export function glow(color) {
  const material = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  if (NIGHT) material.color.multiplyScalar(1.7);
  return material;
}
export const shiny = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.35, ...extra });

export function add(parent, geometry, material, x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export const rounded = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const box = (parent, w, h, d, material, x, y, z, r) => add(parent, rounded(w, h, d, r), material, x, y, z);

export function drawn(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.repaint = (...args) => { paint(canvas.getContext('2d'), width, height, ...args); texture.needsUpdate = true; };
  texture.repaint(0);
  return texture;
}

// Thin ink line around characters: the same shape, slightly puffed out and seen from inside.
const ink = new THREE.MeshBasicMaterial({ color: 0x171a21, side: THREE.BackSide });
ink.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.011;');
};
export function outline(group) {
  if (NIGHT) return;
  const meshes = [];
  group.traverse((o) => { if (o.isMesh && !o.userData.plain) meshes.push(o); });
  for (const mesh of meshes) {
    const line = new THREE.Mesh(mesh.geometry, ink);
    line.userData.plain = true;
    mesh.add(line);
  }
}
