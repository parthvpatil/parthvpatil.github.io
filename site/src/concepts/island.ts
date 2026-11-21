// Concept E, "The Island", HD pass. A floating island lit by a real dusk sky (Poly Haven HDRI), with a
// scanned-rock underside, sand and grass PBR ground, scanned coastal trees, ferns and grass, and the
// real Unitree B1. Parth stands on a lookout in front of the rock peak; each project has a spot a
// quarter turn apart. Hero: the island floats and slowly turns. Each snap turns the island to bring
// the next spot to the front and the camera flies in. Everything loops.
// Assets: Poly Haven (CC0) and unitreerobotics/unitree_ros (BSD-3). See public/island/CREDITS.md.
import * as THREE from 'three';
import { dog } from '../scenes/dog';
import { vahan } from '../scenes/vahan';
import { vulcan } from '../scenes/vulcan';
import { buildMatsya5 } from '../scenes/matsya5';
import { model, pbr, sky, fit, scatter } from '../scenes/assets';
import { type Chapter, ease, easeIn, easeOut, lerp, seg, v, STAND } from '../scenes/kit';
import { stage, keyLight, stops, REDUCE, FILM, narrow } from './common';

// ---------- value noise + fbm ----------
const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const f = (t: number) => t * t * (3 - 2 * t), u = f(xf), w = f(yf), q = f(zf);
  const L = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), w), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), w), q);
}
const fbm = (x: number, y: number, z: number) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.17;
const shadowed = <T extends THREE.Object3D>(m: T, cast = true) => { m.traverse((o) => { o.castShadow = cast; o.receiveShadow = true; }); return m; };
const rnd = (i: number, k: number) => hash(i, k, 7.31);

const R = 9.5; // island top radius
const DEPTH = 12.5;
// Radius of the underside at height y (y <= 0), before noise.
const profile = (y: number) => R * (1 - Math.pow(Math.min(1, -y / DEPTH), 0.75)) + 0.05;

function underside() {
  // Lathe from the rim to a point. Vertical ridges (noise stretched along y) read as eroded cliff
  // columns; vertex colour tints the cliff texture from warm earth at the rim to cool stone below.
  const pts: THREE.Vector2[] = [];
  // Points run tip -> rim: LatheGeometry faces outward only when the profile climbs.
  for (let i = 64; i >= 0; i--) { const t = i / 64; pts.push(new THREE.Vector2(profile(-t * DEPTH), -t * DEPTH)); }
  const geo = new THREE.LatheGeometry(pts, 160);
  const p = geo.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3);
  const top = new THREE.Color(0xb59873), low = new THREE.Color(0x6f7380), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z);
    const ridge = fbm(Math.cos(a) * 3 + 10, y * 0.12, Math.sin(a) * 3), lump = fbm(x * 0.35, y * 0.35, z * 0.35);
    const depth = Math.min(1, -y / 1.2); // keep the rim round so the ground discs sit flush
    const k = 1 + ((ridge - 0.5) * 0.5 + (lump - 0.5) * 0.35) * depth;
    p.setXYZ(i, Math.cos(a) * r * k, y + (y < -0.5 ? (lump - 0.5) * 1.4 : 0), Math.sin(a) * r * k);
    const t = Math.min(1, -y / DEPTH); c.copy(top).lerp(low, Math.pow(t, 0.6)).multiplyScalar(0.8 + lump * 0.4);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, pbr('cliff_side', [10, 2.2], { vertexColors: true, normalScale: new THREE.Vector2(1.4, 1.4) }));
  return shadowed(m, false);
}

const COVE = new THREE.Vector3(0, 0, 5.6), CR = 2.7, RIM = -0.55;
/** Ground height: flat top, a beach that rolls down to the cliff edge, and the lagoon basin. */
function groundY(x: number, z: number) {
  const r = Math.hypot(x, z), n = (fbm(x * 0.4, 3.1, z * 0.4) - 0.5) * 0.18;
  const edge = THREE.MathUtils.smoothstep(r, R - 2.3, R); let y = n * (1 - edge) + RIM * edge * edge;
  const d = Math.hypot(x - COVE.x, z - COVE.z); y -= 1.45 * (1 - THREE.MathUtils.smoothstep(d, CR - 0.9, CR + 0.35));
  return y;
}
/** Polar-grid terrain out to `maxR(angle)`, lifted by `lift`; UVs are world x/z so textures tile evenly. */
function terrain(maxR: (a: number) => number, lift: number, keep: (x: number, z: number) => boolean = () => true) {
  const A = 256, Rn = 72, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= Rn; j++) for (let i = 0; i < A; i++) { const a = (i / A) * Math.PI * 2, r = (j / Rn) * maxR(a), x = Math.sin(a) * r, z = Math.cos(a) * r;
    pos.push(x, groundY(x, z) + lift, z); uv.push(x, -z); }
  for (let j = 0; j < Rn; j++) for (let i = 0; i < A; i++) { const a = j * A + i, b = j * A + (i + 1) % A, c = a + A, d = b + A;
    const cx = (pos[a * 3] + pos[d * 3]) / 2, cz = (pos[a * 3 + 2] + pos[d * 3 + 2]) / 2; if (!keep(cx, cz)) continue; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Soft cumulus puff on a canvas, used as camera-facing sprites. */
function cloudTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
  for (let i = 0; i < 26; i++) {
    const x = 128 + (hash(i, 1, 3) - 0.5) * 130, y = 140 + (hash(i, 2, 3) - 0.5) * 60, r = 30 + hash(i, 3, 3) * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function run() {
  // HDR sky values exceed 1, so bloom only picks up the sun glow and lit spray, not the whole frame.
  const S = stage({ bg: 0x6d6f8f, fog: 0.0035, bloom: 0.18, bloomThreshold: 2.2, exposure: 0.72, env: 1.0 });
  const { scene, camera, renderer } = S;
  const pmrem = new THREE.PMREMGenerator(renderer);
  sky('qwantani_dusk_2_puresky_2k.hdr').then((t) => {
    scene.background = t; scene.environment = pmrem.fromEquirectangular(t).texture;
    scene.backgroundIntensity = 0.85; scene.environmentIntensity = 0.9; scene.backgroundRotation.y = scene.environmentRotation.y = 1.9;
  });

  const sun = keyLight(scene, 0xffc9a0, 2.2, 15); sun.position.set(-16, 13, 9); sun.shadow.mapSize.set(4096, 4096);
  scene.add(new THREE.HemisphereLight(0xb7c2ff, 0x4a3a40, 0.25));

  // Island.
  const island = new THREE.Group(); scene.add(island);
  const body = new THREE.Group(); island.add(body);
  const under = underside(); under.position.y = RIM + 0.02; body.add(under);

  // Top: sand ring and a grass cap with wavy edges; the lagoon cove at the front (+z).
  // One terrain for the sand (whole top, beach rolling into the cliff, basin for the lagoon) and a
  // second, slightly lifted, for the grass, clipped by a wavy edge and kept out of the basin.
  body.add(shadowed(new THREE.Mesh(terrain(() => R + 0.02, 0), pbr('coast_sand_01', 0.16)), false));
  const grassR = (a: number) => R - 1.6 + (fbm(Math.cos(a) * 2 + 4, Math.sin(a) * 2, 4) - 0.5) * 1.1;
  body.add(shadowed(new THREE.Mesh(terrain(grassR, 0.025, (x, z) => Math.hypot(x - COVE.x, z - COVE.z) > CR + 0.45), pbr('leafy_grass', 0.22, { color: 0xd8e6c2, polygonOffset: true, polygonOffsetFactor: -1 })), false));

  // Lagoon.
  const WY = -0.12;
  const ripple = pbr('coast_sand_01', 1.2).normalMap!.clone(); ripple.repeat.set(1.2, 1.2);
  const wGeo = new THREE.CircleGeometry(CR + 0.1, 64).rotateX(-Math.PI / 2); const wBase = (wGeo.attributes.position.array as Float32Array).slice();
  const water = new THREE.Mesh(wGeo, new THREE.MeshPhysicalMaterial({ color: 0x14606c, roughness: 0.22, metalness: 0, specularIntensity: 0.35, transparent: true, opacity: 0.86, depthWrite: false, normalMap: ripple, normalScale: new THREE.Vector2(0.25, 0.25), envMapIntensity: 0.03 }));
  water.position.set(COVE.x, WY, COVE.z); water.renderOrder = 2; body.add(water);
  const foam = new THREE.Mesh(new THREE.RingGeometry(CR - 0.15, CR + 0.02, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
  foam.position.set(COVE.x, WY + 0.02, COVE.z); body.add(foam);
  // Waterfall off the front rim: two scrolling layers plus spray.
  const fallC = document.createElement('canvas'); fallC.width = 128; fallC.height = 512; const fg = fallC.getContext('2d')!;
  for (let i = 0; i < 1600; i++) { const x = Math.random() * 128, y = Math.random() * 512, w = 1 + Math.random() * 3, h = 10 + Math.random() * 60, b = 200 + Math.random() * 55;
    fg.fillStyle = `rgba(${b - 20},${b},255,${0.08 + Math.random() * 0.3})`; fg.fillRect(x, y, w, h); if (y + h > 512) fg.fillRect(x, y - 512, w, h); } // wrap so the texture tiles
  // Fade the sides so the sheet has no hard vertical edges.
  fg.globalCompositeOperation = 'destination-in'; const edge = fg.createLinearGradient(0, 0, 128, 0);
  edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(0.25, 'rgba(0,0,0,1)'); edge.addColorStop(0.75, 'rgba(0,0,0,1)'); edge.addColorStop(1, 'rgba(0,0,0,0)'); fg.fillStyle = edge; fg.fillRect(0, 0, 128, 512);
  const fallT = new THREE.CanvasTexture(fallC); fallT.wrapS = fallT.wrapT = THREE.RepeatWrapping; fallT.repeat.set(1, 2);
  const fallT2 = fallT.clone(); fallT2.repeat.set(1.3, 1.4);
  const fallMat = (t: THREE.Texture, o: number) => new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const fallGeo = new THREE.PlaneGeometry(1.4, 18, 1, 32); const fp = fallGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fp.count; i++) { const t = (9 - fp.getY(i)) / 18; fp.setX(i, fp.getX(i) * (1 + t * 0.9)); fp.setZ(i, Math.pow(t, 0.6) * 1.6 + (t < 0.03 ? -0.35 * (1 - t / 0.03) : 0)); }
  const fall = new THREE.Group(); fall.add(new THREE.Mesh(fallGeo, fallMat(fallT, 0.75)), new THREE.Mesh(fallGeo, fallMat(fallT2, 0.45)));
  fall.position.set(COVE.x, RIM - 9, R + 0.1); island.add(fall);
  const mistGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(400 * 3).map((_, i) => (i % 3 === 1 ? -Math.random() * 17 : (Math.random() - 0.5) * 2.6)), 3));
  const mist = new THREE.Points(mistGeo, new THREE.PointsMaterial({ color: 0xe8f6ff, size: 0.07, transparent: true, opacity: 0.55, depthWrite: false }));
  mist.position.set(COVE.x, 0, R + 0.7); island.add(mist);

  // Parth on a small stone lookout in front of the peak.
  const me = new THREE.Group(); me.position.set(0, 0.25, 0.6); body.add(me);
  me.add(shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.35, 48), pbr('cliff_side', 0.6))));
  const tex = new THREE.TextureLoader().load((document.getElementById('m-icse') as HTMLImageElement)?.src ?? '/media/icse-2025.webp'); tex.colorSpace = THREE.SRGBColorSpace;
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.87), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, roughness: 0.75, side: THREE.DoubleSide }));
  card.position.y = 0.17 + 0.94; card.castShadow = true; me.add(card);

  // ---------- HD set dressing (loads async; the island is usable before it arrives) ----------
  const sway: { o: THREE.Object3D; k: number }[] = [];
  const put = (o: THREE.Object3D, x: number, y: number, z: number, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; body.add(o); return o; };
  // Rock peak behind the lookout.
  model('models/coast_rocks_05.glb').then((m) => put(fit(m, 6.2), 0.2, -0.25, -2.6, 0.4));
  model('models/boulder_01.glb').then((m) => { put(fit(m, 2.6), -2.6, -0.2, -1.6, 1.2); });
  model('models/namaqualand_boulder_02.glb').then((m) => { put(fit(m, 2.1), 2.7, -0.2, -1.5, -0.6); });
  // Rim skirt: cliff scans around the edge break the lathe's clean silhouette.
  model('models/namaqualand_cliff_01.glb').then((m) => { for (let i = 0; i < 8; i++) { const a = Math.PI / 4 + Math.floor(i / 2) * (Math.PI / 2) + (i % 2 ? 0.28 : -0.28); // two per diagonal, none in front of a spot
    const c = fit(i ? m.clone(true) : m, 4.2 + rnd(i, 1) * 1.6); c.scale.y *= 0.9 + rnd(i, 2) * 0.5;
    put(c, Math.cos(a) * (R - 0.4), -3.2 - rnd(i, 3) * 0.8, Math.sin(a) * (R - 0.4), -a + Math.PI / 2); } });
  // Stalactites: boulders stretched downward under the island.
  Promise.all([model('models/boulder_01.glb'), model('models/namaqualand_boulder_02.glb')]).then(([a, b]) => {
    for (let i = 0; i < 12; i++) { const ang = rnd(i, 4) * 6.283, r = 1.5 + rnd(i, 5) * 4.8, h = 2.2 + rnd(i, 6) * 3.5;
      const s = fit((i % 2 ? a : b).clone(true), 1.4 + rnd(i, 7) * 1.2); s.scale.y = h / 1.4; s.rotation.x = Math.PI;
      const top = -DEPTH * Math.pow(Math.max(0, 1 - r / R), 1 / 0.75) + 0.6; // follow the underside profile
      put(s, Math.cos(ang) * r, top, Math.sin(ang) * r, ang); } });
  // Coastal trees on the diagonals, between the four project spots, so none blocks a close-up.
  const trees: [string, number, number, number][] = [['island_tree_02', 45, 7.2, 3.6], ['island_tree_02', 135, 7.4, 3.2], ['island_tree_01', 225, 7.1, 4.1], ['island_tree_02', 315, 7.3, 3.4], ['island_tree_01', 196, 3.4, 4.6], ['island_tree_02', 160, 3.9, 3.0]];
  trees.forEach(([name, deg, r, h], i) => model(`models/${name}.glb`).then((m) => { const a = deg * Math.PI / 180;
    const t = fit(m, h, 'y'); put(t, Math.sin(a) * r, groundY(Math.sin(a) * r, Math.cos(a) * r) - 0.1, Math.cos(a) * r, rnd(i, 8) * 6.28); sway.push({ o: t, k: i }); }));
  // Ground cover: ferns at tree bases, grass tufts along the grass edge, pebbles on the beach.
  scatter('models/fern_02.glb', 34, 0.9, (i, m) => { const [, deg, r] = trees[i % trees.length], a = deg * Math.PI / 180 + (rnd(i, 9) - 0.5) * 0.7, rr = r + (rnd(i, 10) - 0.5) * 2.2;
    m.compose(v(Math.sin(a) * rr, groundY(Math.sin(a) * rr, Math.cos(a) * rr) - 0.02, Math.cos(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd(i, 11) * 6.28, 0)), v(1, 1, 1).multiplyScalar(0.7 + rnd(i, 12) * 0.8)); }).then((g) => body.add(g));
  scatter('models/grass_bermuda_01.glb', 90, 0.8, (i, m) => { const a = (i / 90) * Math.PI * 2 + rnd(i, 13) * 0.05, rr = R - 1.25 + (rnd(i, 14) - 0.5) * 0.5;
    const nearCove = Math.hypot(Math.sin(a) * rr - COVE.x, Math.cos(a) * rr - COVE.z) < CR + 0.8;
    m.compose(v(Math.sin(a) * rr, nearCove ? -50 : groundY(Math.sin(a) * rr, Math.cos(a) * rr), Math.cos(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd(i, 15) * 6.28, 0)), v(1, 1, 1).multiplyScalar(0.8 + rnd(i, 16) * 0.7)); }).then((g) => body.add(g));
  scatter('models/rock_moss_set_01.glb', 40, 0.9, (i, m) => { const a = rnd(i, 17) * 6.283, rr = R - 0.7 - rnd(i, 18) * 0.6;
    const nearCove = Math.hypot(Math.sin(a) * rr - COVE.x, Math.cos(a) * rr - COVE.z) < CR + 0.6;
    m.compose(v(Math.sin(a) * rr, nearCove ? -50 : groundY(Math.sin(a) * rr, Math.cos(a) * rr) - 0.08, Math.cos(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd(i, 19) * 6.28, 0)), v(1, 1, 1).multiplyScalar(0.3 + rnd(i, 20) * 0.5)); }).then((g) => body.add(g));
  scatter('models/rock_moss_set_01.glb', 120, 1.3, (i, m) => { const a = (i / 120) * Math.PI * 2 + (rnd(i, 30) - 0.5) * 0.04, rr = R - 0.05 + (rnd(i, 31) - 0.5) * 0.35;
    const lip = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - 0) < 0.11; // a = 0 is +z, the waterfall
    m.compose(v(Math.sin(a) * rr, lip ? -50 : RIM - 0.25 - rnd(i, 32) * 0.3, Math.cos(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd(i, 33) - 0.5) * 0.8, rnd(i, 34) * 6.28, (rnd(i, 35) - 0.5) * 0.8)), v(1, 0.8 + rnd(i, 36) * 0.6, 1).multiplyScalar(0.7 + rnd(i, 37) * 0.7)); }).then((g) => body.add(g));

  // Project spots around the island, a quarter turn apart, each on its own pad.
  const spot = (i: number, mat: THREE.Material, w = 5, d = 3.2) => {
    const sector = new THREE.Group(); sector.rotation.y = -(i * Math.PI) / 2; body.add(sector);
    const h = new THREE.Group(); h.position.set(0, 0.2, 5.4); sector.add(h);
    const pad = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), mat), false); pad.position.y = -0.05; h.add(pad);
    const holder = new THREE.Group(); holder.position.y = 0.075 - STAND.h * 0.85; holder.scale.setScalar(0.85); h.add(holder); return holder;
  };
  // Matsya: the cove itself (index 0, +z).
  const m5 = buildMatsya5(); const auvBody = m5.group; auvBody.scale.setScalar(0.8); body.add(auvBody);
  const P = 500, seeds = new Float32Array(P * 4).map(() => Math.random()), pGeo = new THREE.BufferGeometry(), ppos = new Float32Array(P * 3);
  pGeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3)); body.add(new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: 0.85, depthWrite: false })));
  const IMPACT = 0.34;
  const yAt = (p: number) => p < IMPACT ? lerp(6, WY, easeIn(seg(p, 0.06, IMPACT))) : lerp(WY, -0.9, easeOut(seg(p, IMPACT, 0.7)));
  const matsya: Chapter = { origin: COVE, duration: 4.2,
    update(p, t) {
      const y = yAt(p); auvBody.position.set(COVE.x, y + (p > 0.7 ? Math.sin(t * 1.2) * 0.03 : 0), COVE.z); auvBody.rotation.set(0, 0.4 + Math.sin(t * 0.3) * 0.08, -0.15 * seg(p, IMPACT, 0.45) * (1 - seg(p, 0.5, 0.8))); m5.spin(y < WY ? t : 0);
      const since = Math.max(0, p - IMPACT) * 10, a = wGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < a.length; i += 3) { const r = Math.hypot(wBase[i], wBase[i + 2]); let h = Math.sin(wBase[i] * 2 + t * 1.4) * 0.015 + Math.cos(wBase[i + 2] * 2.3 + t) * 0.015; if (since > 0) { const d = r - since * 1.1; h += Math.exp(-d * d * 8) * 0.1 * Math.exp(-since * 0.45) * Math.cos(d * 8); } a[i + 1] = h * (1 - r / (CR + 0.1)); }
      wGeo.attributes.position.needsUpdate = true; wGeo.computeVertexNormals();
      const k = since * 0.35; for (let i = 0; i < P; i++) { const ang = seeds[i * 4] * 6.283, s = 0.4 + seeds[i * 4 + 1], up = 1.2 + seeds[i * 4 + 2] * 2.2, tt = Math.max(0, k - seeds[i * 4 + 3] * 0.12), yy = up * tt - 4.9 * tt * tt, on = since > 0 && yy > -0.01 && tt < 1.2;
        ppos[i * 3] = on ? COVE.x + Math.cos(ang) * s * tt : 0; ppos[i * 3 + 1] = on ? WY + yy : -99; ppos[i * 3 + 2] = on ? COVE.z + Math.sin(ang) * s * tt : 0; }
      pGeo.attributes.position.needsUpdate = true;
    },
    hud(p) { return [-Math.max(0, WY - yAt(p)) * 1.8, lerp(100, 10, seg(p, 0.5, 1))]; } };
  const stone = pbr('cliff_side', [1.6, 1]), deck = pbr('brown_planks_05', [1.6, 1]), concrete = pbr('concrete_floor_02', [1.6, 1]);
  const chapters: Chapter[] = [matsya,
    dog(spot(1, stone) as unknown as THREE.Scene, v(0, STAND.h, 0), { real: true }),
    vahan(spot(2, deck) as unknown as THREE.Scene, v(0, STAND.h, 0)),
    vulcan(spot(3, concrete) as unknown as THREE.Scene, v(0, STAND.h, 0))];

  // Sky life: soft cloud banks below and around, and small rock fragments orbiting the island.
  const cloudT = cloudTexture(); const clouds: THREE.Sprite[] = [];
  for (let i = 0; i < 46; i++) { const a = rnd(i, 21) * 6.283, r = 20 + rnd(i, 22) * 30;
    const sMat = new THREE.SpriteMaterial({ map: cloudT, color: new THREE.Color(0xffe2d0).lerp(new THREE.Color(0x9aa0c8), rnd(i, 23)), transparent: true, opacity: 0.55 + rnd(i, 24) * 0.35, depthWrite: false, fog: true });
    const s = new THREE.Sprite(sMat); s.position.set(Math.cos(a) * r, -9 - rnd(i, 25) * 12, Math.sin(a) * r - 8); s.scale.set(16 + rnd(i, 26) * 18, 7 + rnd(i, 27) * 6, 1); s.userData.a = a; s.userData.r = r; scene.add(s); clouds.push(s); }
  const frags: THREE.Object3D[] = [];
  model('models/boulder_01.glb').then((m) => { for (let i = 0; i < 8; i++) { const f = fit(i ? m.clone(true) : m, 0.7 + rnd(i, 28) * 1.0); scene.add(f); frags.push(f); } });

  const loopStart = chapters.map((_, i) => -i * 1.6);
  const loopP = (i: number, now: number) => { const d = chapters[i].duration ?? 4; return Math.min(1, (Math.max(0, now - loopStart[i]) % (d + 2.4)) / d); };
  let turn = 0, turnFrom = 0, turnTo = 0, turnStart = -1e9;
  const turnFor = (i: number) => { const base = i * Math.PI / 2; let a = base + Math.round((turn - base) / (2 * Math.PI)) * 2 * Math.PI; if (a - turn > Math.PI) a -= 2 * Math.PI; if (turn - a > Math.PI) a += 2 * Math.PI; return a; };
  const far = () => (narrow() ? 1.45 : 1);
  const arts = [...document.querySelectorAll<HTMLElement>('[data-chapter]')];
  const D = stops({
    camera, chapters: [], byStop: [[], [], [], [], [], []], move: 1.5,
    shot: (i) => i === 0 ? { pos: v(-1, 7 * far(), 30 * far()), target: v(-4.5, -2.2, 0) }
      : i === 5 ? { pos: v(-3, -21, 17 * far()), target: v(-1, -6, 0) }
      : i === 1 ? { pos: v(-1.2, 4.2 * far(), 12.4 * far()), target: v(-0.3, -0.2, 5.4) }
      : { pos: v(-1.2, 2.9 * far(), 11.6 * far()), target: v(-0.4, 0.5, 5.5) },
    onFrame(now, stop) {
      if (stop >= 1 && stop <= 4) { const want = turnFor(stop - 1); if (Math.abs(want - turnTo) > 1e-3) { turnFrom = turn; turnTo = want; turnStart = FILM ? -1e9 : now; loopStart[stop - 1] = FILM ? 0 : now + 0.9; } turn = lerp(turnFrom, turnTo, REDUCE ? 1 : ease(Math.min(1, (now - turnStart) / 1.5))); }
      else if (!REDUCE) { turn += 0.0025; turnFrom = turnTo = turn; }
      island.rotation.y = turn; island.position.y = REDUCE ? 0 : Math.sin(now * 0.6) * 0.18;
      chapters.forEach((c, i) => c.update(REDUCE ? 1 : loopP(i, now), REDUCE ? 0 : now));
      arts.forEach((el, i) => { const p = REDUCE ? 1 : loopP(i, now), vals = chapters[i].hud(p);
        el.querySelectorAll<HTMLElement>('[data-hud]').forEach((e, j) => (e.textContent = vals[j]?.toFixed(Number(e.dataset.digits ?? 1)) ?? ''));
        const vd = el.querySelector<HTMLElement>('[data-verdict]'); if (vd) vd.dataset.state = p >= 1 ? 'pass' : 'run'; });
      if (!REDUCE) sway.forEach(({ o, k }) => { o.rotation.z = Math.sin(now * 0.8 + k) * 0.012; o.rotation.x = Math.cos(now * 0.7 + k) * 0.01; });
      fallT.offset.y = -now * 0.9; fallT2.offset.y = -now * 1.25; ripple.offset.set(now * 0.01, now * 0.013);
      me.rotation.y = Math.atan2(camera.position.x - 0, camera.position.z - 0) - island.rotation.y;
      clouds.forEach((c, i) => { const a = c.userData.a + now * 0.004 * (i % 2 ? 1 : -1); c.position.x = Math.cos(a) * c.userData.r; c.position.z = Math.sin(a) * c.userData.r - 8; });
      frags.forEach((f, i) => { const a = now * (0.05 + i * 0.008) + i; const r = 12.5 + (i % 3) * 2; f.position.set(Math.cos(a) * r, -1.5 + Math.sin(now * 0.5 + i) * 0.6 - (i % 4) * 1.4, Math.sin(a) * r); f.rotation.set(now * 0.1 + i, now * 0.07, 0); });
    },
  });
  D.start(S.render);
}
