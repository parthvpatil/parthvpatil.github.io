// Loads the HD assets for the island: CC0 Poly Haven scans (glb, meshopt + webp) and PBR texture sets.
// Everything is cached by URL, so several placements of one model share geometry and textures.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const BASE = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/island`;
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const tex = new THREE.TextureLoader();
const cache = new Map<string, Promise<THREE.Group>>();
// The self-contained review mock embeds every asset as a data URI in window.__ISLAND_ASSETS.
const at = (path: string) => (globalThis as { __ISLAND_ASSETS?: Record<string, string> }).__ISLAND_ASSETS?.[path] ?? `${BASE}/${path}`;

/** Load a model once; each call returns a fresh clone that shares geometry and materials. */
export function model(path: string): Promise<THREE.Group> {
  const url = at(path);
  if (!cache.has(url)) cache.set(url, gltf.loadAsync(url).then((g) => {
    g.scene.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true;
      for (const mat of [m.material].flat() as THREE.MeshStandardMaterial[]) {
        // Foliage ships as alpha BLEND; alpha test sorts correctly and casts proper leaf shadows.
        if (mat.transparent || mat.alphaTest > 0) { mat.transparent = false; mat.alphaTest = 0.45; mat.depthWrite = true; m.castShadow = true; }
        if (mat.map) mat.map.anisotropy = 8;
      }
    });
    return g.scene;
  }));
  return cache.get(url)!.then((s) => s.clone(true));
}

/** A tiling PBR material from a Poly Haven texture set (diff / nor_gl / arm in tex/). */
export function pbr(name: string, repeat: number | [number, number], extra: THREE.MeshStandardMaterialParameters = {}) {
  const load = (map: string, srgb = false) => { const t = tex.load(at(`tex/${name}_${map}.webp`));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...(typeof repeat === 'number' ? [repeat, repeat] as const : repeat)); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const arm = load('arm');
  return new THREE.MeshStandardMaterial({ map: load('diff', true), normalMap: load('nor_gl'), aoMap: arm, roughnessMap: arm, metalnessMap: arm, metalness: 1, roughness: 1, ...extra });
}

/** Equirect HDR sky; resolves to the texture so the caller can set background and environment. */
export function sky(file: string) {
  return new HDRLoader().loadAsync(at(`hdri/${file}`)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; return t; });
}

/** Fit a model so its largest horizontal extent is `size`, base resting on y = 0, centred on x/z. */
export function fit(o: THREE.Object3D, size: number, by: 'xz' | 'y' = 'xz') {
  const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3());
  const k = size / (by === 'y' ? s.y : Math.max(s.x, s.z)); o.scale.multiplyScalar(k);
  const c = b.getCenter(new THREE.Vector3()).multiplyScalar(k);
  o.position.set(-c.x, -b.min.y * k, -c.z);
  const w = new THREE.Group(); w.add(o); return w;
}

/**
 * Instance every mesh of a model at many transforms (one draw call per sub-mesh). `place(i, m)` writes
 * the i-th transform into m in the parent's space; the model is first normalised so its footprint is
 * `size` wide and its base sits on y = 0.
 */
export async function scatter(path: string, count: number, size: number, place: (i: number, m: THREE.Matrix4) => void) {
  const src = fit(await model(path), size); src.updateMatrixWorld(true);
  const out = new THREE.Group(), m = new THREE.Matrix4(), part = new THREE.Matrix4();
  src.traverse((o) => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
    const inst = new THREE.InstancedMesh(mesh.geometry, mesh.material, count); inst.castShadow = true; inst.receiveShadow = true;
    part.copy(mesh.matrixWorld);
    for (let i = 0; i < count; i++) { place(i, m); inst.setMatrixAt(i, m.clone().multiply(part)); }
    inst.computeBoundingSphere(); out.add(inst);
  });
  return out;
}

export const ASSET_BASE = BASE;
