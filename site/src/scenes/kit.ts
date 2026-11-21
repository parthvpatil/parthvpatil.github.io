// Shared helpers for the single-world scene.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export interface Shot { pos: THREE.Vector3; target: THREE.Vector3 }
export interface Chapter {
  origin: THREE.Vector3;            // where the chapter lives in the world (top of its test stand)
  update(p: number, t: number): void; // p = 0..1 progress of its one-shot animation, t = seconds (idle motion)
  hud(p: number): number[];
  duration?: number;                // seconds the animation takes when its page arrives
  shot?(p: number): Shot;
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeIn = (x: number) => x * x * x;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const mat = (color: number, roughness = 0.5, metalness = 0.1, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, metalness, clearcoat: 0.3, clearcoatRoughness: 0.4, ...extra });

export function mesh(geo: THREE.BufferGeometry, m: THREE.Material, cast = true, receive = true) {
  const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = receive; return o;
}
export const rbox = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2));

/** Soft radial contact shadow that blends into any floor. */
export function contactShadow(size = 2, opacity = 0.55) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!; const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, `rgba(0,0,0,${opacity})`); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.renderOrder = 1; return m;
}

/** Radial alpha texture: opaque centre fading to 0 at the rim, so patches melt into the floor. */
export function radialAlpha(inner = 0.35) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!; const grd = g.createRadialGradient(128, 128, 128 * inner, 128, 128, 128);
  grd.addColorStop(0, '#fff'); grd.addColorStop(1, '#000');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/** The shared test stand every project sits on: a graphite slab with a lit edge. Same size everywhere. */
export const STAND = { w: 5.0, d: 3.2, h: 0.24 };
export function stand(color = 0xa3e635) {
  const g = new THREE.Group();
  const top = mesh(rbox(STAND.w, STAND.h, STAND.d, 0.06), new THREE.MeshPhysicalMaterial({ color: 0x1c2026, roughness: 0.55, metalness: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.5 }), false, true);
  top.position.y = STAND.h / 2; g.add(top);
  const edge = new THREE.Mesh(rbox(STAND.w + 0.02, 0.012, STAND.d + 0.02, 0.006), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: 0.9 }));
  edge.position.y = 0.05; g.add(edge);
  const inset = mesh(new THREE.PlaneGeometry(STAND.w - 0.5, STAND.d - 0.5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x161a1f, roughness: 0.9 }), false, true);
  inset.position.y = STAND.h + 0.002; g.add(inset);
  return { group: g, edge: edge.material as THREE.MeshStandardMaterial };
}
