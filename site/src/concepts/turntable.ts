// Concept A v2, "The Turntable" on a futuristic observation deck.
// - Opens looking straight down, then flies in to the platform.
// - With no input the platform keeps turning by itself: each project comes to the front, the camera
//   pushes in until the quadrant fills the screen, and its test plays. Every robot also loops its own
//   test continuously, so the whole platform is alive.
// - The first scroll, key, touch or real pointer movement hands control to the visitor: scroll snaps
//   between projects. After 20 s idle at the top, autoplay resumes.
// - Matsya's quadrant is open water flush with the deck (no tank). Parth stands on the centre hub.
import * as THREE from 'three';
import { dog } from '../scenes/dog';
import { vahan } from '../scenes/vahan';
import { vulcan } from '../scenes/vulcan';
import { buildMatsya5 } from '../scenes/matsya5';
import { type Chapter, ease, easeIn, easeOut, lerp, seg, v, mesh, rbox, STAND, contactShadow } from '../scenes/kit';
import { stage, keyLight, textPlane, FILM, REDUCE, narrow, type Shot } from './common';
import { futureDeck } from './turntable-env';

const R = 7.6, TOP = 1.2, HUB = 1.35, WATER = TOP - 0.12;

function matsyaPool(parent: THREE.Object3D): Chapter {
  // Quadrant centred on +z: a sunken basin with a rippling surface level with the deck.
  const g = new THREE.Group(); parent.add(g);
  const th0 = -Math.PI / 4, thL = Math.PI / 2; // CylinderGeometry angles: x = sin(t), z = cos(t)
  const basin = mesh(new THREE.CylinderGeometry(R - 0.2, R - 0.2, 0.06, 64, 1, false, th0, thL), new THREE.MeshStandardMaterial({ color: 0x06222c, roughness: 0.9 }), false, true);
  basin.position.y = 0.12; g.add(basin);
  const rim = mesh(new THREE.CylinderGeometry(R, R, TOP, 64, 1, true, th0, thL), new THREE.MeshPhysicalMaterial({ color: 0x1e232b, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }), false, true);
  rim.position.y = TOP / 2; g.add(rim);
  for (const a of [th0, th0 + thL]) { const wall = mesh(new THREE.PlaneGeometry(R - HUB, TOP), new THREE.MeshStandardMaterial({ color: 0x0d2a33, roughness: 0.8, side: THREE.DoubleSide }), false, true);
    wall.position.set(Math.sin(a) * (HUB + R) / 2, TOP / 2, Math.cos(a) * (HUB + R) / 2); wall.rotation.y = a + Math.PI / 2; g.add(wall); }
  const glow = new THREE.PointLight(0x2fd0f0, 10, 7, 1.5); glow.position.set(0, 0.35, 4.4); g.add(glow);
  // Ring-sector water surface (RingGeometry angles after rotateX(-PI/2): x = cos, z = -sin).
  const sGeo = new THREE.RingGeometry(HUB, R - 0.02, 96, 28, -Math.PI * 3 / 4, Math.PI / 2).rotateX(-Math.PI / 2);
  const surf = new THREE.Mesh(sGeo, new THREE.MeshPhysicalMaterial({ color: 0x1b8fb0, roughness: 0.06, metalness: 0.05, transmission: 0.55, thickness: 1.2, ior: 1.33, transparent: true, opacity: 0.82, depthWrite: false }));
  surf.position.y = WATER; surf.renderOrder = 2; g.add(surf);
  const vol = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.25, R - 0.25, WATER - 0.16, 64, 1, false, th0, thL), new THREE.MeshPhysicalMaterial({ color: 0x0f6f8a, transparent: true, opacity: 0.35, roughness: 0.3, depthWrite: false }));
  vol.position.y = 0.16 + (WATER - 0.16) / 2; vol.renderOrder = 1; g.add(vol);
  const base = (sGeo.attributes.position.array as Float32Array).slice();
  const m5 = buildMatsya5(); const body = m5.group; body.scale.setScalar(0.85); g.add(body);
  const P = 700, seeds = new Float32Array(P * 4).map(() => Math.random()), pGeo = new THREE.BufferGeometry(), pos = new Float32Array(P * 3);
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.add(new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xe2f6fb, size: 0.035, transparent: true, opacity: 0.8, depthWrite: false })));
  const C = v(0, 0, 4.6), IMPACT = 0.34;
  const yAt = (p: number) => p < IMPACT ? lerp(5.2, WATER, easeIn(seg(p, 0.06, IMPACT))) : lerp(WATER, 0.62, easeOut(seg(p, IMPACT, 0.7)));
  return {
    origin: C, duration: 4.2,
    update(p, t) {
      const y = yAt(p);
      body.position.set(C.x, y + (p > 0.7 ? Math.sin(t * 1.2) * 0.03 : 0), C.z);
      body.rotation.set(0, 0.35 + Math.sin(t * 0.3) * 0.06, -0.12 * seg(p, IMPACT, 0.45) * (1 - seg(p, 0.5, 0.8)));
      m5.spin(y < WATER ? t : 0);
      const since = Math.max(0, p - IMPACT) * 10, a = sGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < a.length; i += 3) { const dx = base[i] - C.x, dz = base[i + 2] - C.z, r = Math.hypot(dx, dz);
        let h = Math.sin(base[i] * 1.6 + t * 1.1) * 0.012 + Math.cos(base[i + 2] * 1.9 + t * 0.9) * 0.012;
        if (since > 0) { const d = r - since * 1.3; h += Math.exp(-d * d * 6) * 0.09 * Math.exp(-since * 0.45) * Math.cos(d * 7); }
        a[i + 1] = h; }
      sGeo.attributes.position.needsUpdate = true; sGeo.computeVertexNormals();
      const k = since * 0.35;
      for (let i = 0; i < P; i++) { const ang = seeds[i * 4] * Math.PI * 2, sp = 0.5 + seeds[i * 4 + 1], up = 1.5 + seeds[i * 4 + 2] * 2.8;
        const tt = Math.max(0, k - seeds[i * 4 + 3] * 0.12), yy = up * tt - 4.9 * tt * tt, on = since > 0 && yy > -0.01 && tt < 1.2;
        pos[i * 3] = on ? C.x + Math.cos(ang) * sp * tt * 1.4 : 0; pos[i * 3 + 1] = on ? WATER + yy : -99; pos[i * 3 + 2] = on ? C.z + Math.sin(ang) * sp * tt * 1.4 : 0; }
      pGeo.attributes.position.needsUpdate = true;
      glow.intensity = 9 + Math.sin(t * 0.8) * 1.2;
    },
    hud(p) { return [-Math.max(0, WATER - yAt(p)) * 1.6, lerp(100, 10, seg(p, 0.5, 1))]; },
  };
}

export function run() {
  const S = stage({ bg: 0x070a10, fog: 0.012, bloom: 0.32, exposure: 1.0 });
  const { scene, camera } = S;
  const key = keyLight(scene, 0xf4f0ff, 1.9, 10); key.position.set(5, 16, 9);
  scene.add(new THREE.HemisphereLight(0x9fc4ff, 0x080a10, 0.35));
  const spot = new THREE.SpotLight(0xffffff, 60, 30, 0.55, 0.7, 1.3); spot.position.set(0, 15, 7); spot.target.position.set(0, 0, 3); scene.add(spot, spot.target);
  const DECK = futureDeck(scene);

  // Platform: three solid quadrants (the fourth is the pool), lit edge, dividers, centre hub.
  const plat = new THREE.Group(); scene.add(plat);
  const deckM = new THREE.MeshPhysicalMaterial({ color: 0x1e232b, roughness: 0.45, metalness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  plat.add(mesh(new THREE.CylinderGeometry(R, R + 0.12, TOP, 128, 1, false, Math.PI / 4, Math.PI * 1.5), deckM, false, true).translateY(TOP / 2));
  plat.add(matsyaGroupHolder());
  function matsyaGroupHolder() { const h = new THREE.Group(); (h as any).isHolder = true; return h; }
  const poolHolder = plat.children[1];
  const edge = new THREE.Mesh(new THREE.TorusGeometry(R + 0.07, 0.03, 8, 240), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xa3e635, emissiveIntensity: 1.8 }));
  edge.rotation.x = Math.PI / 2; edge.position.y = TOP - 0.06; plat.add(edge);
  const divM = new THREE.MeshStandardMaterial({ color: 0x0f1216, emissive: 0x5ee7ff, emissiveIntensity: 0.5 });
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; const d = mesh(rbox(R - HUB, 0.12, 0.08, 0.02), divM); d.position.set(Math.sin(a) * (R + HUB) / 2, TOP + 0.06, Math.cos(a) * (R + HUB) / 2); d.rotation.y = a + Math.PI / 2; plat.add(d); }
  const hub = mesh(new THREE.CylinderGeometry(HUB, HUB + 0.1, TOP + 0.5, 64), new THREE.MeshPhysicalMaterial({ color: 0x2a3038, metalness: 0.8, roughness: 0.25, clearcoat: 1 })); hub.position.y = (TOP + 0.5) / 2; plat.add(hub);
  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(HUB + 0.02, 0.025, 8, 120), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveIntensity: 2 })); hubRing.rotation.x = Math.PI / 2; hubRing.position.y = TOP + 0.5; plat.add(hubRing);
  const label = textPlane([{ text: 'PARTH VINOD PATIL', font: '600 58px "JetBrains Mono", monospace', color: 'rgba(163,230,53,.85)', y: 0.2 }], 5.4, 0.7);
  label.rotation.x = -Math.PI / 2; label.position.set(0, 0.02, 9.2); scene.add(label);

  // Parth on the hub: the ICSE talk cut-out, always turning to face the camera.
  const me = new THREE.Group(); me.position.y = TOP + 0.5; plat.add(me);
  const tex = new THREE.TextureLoader().load((document.getElementById('m-icse') as HTMLImageElement)?.src ?? '/media/icse-2025.webp'); tex.colorSpace = THREE.SRGBColorSpace;
  const meH = 2.3, meW = meH * 540 / 578;
  const card = new THREE.Mesh(new THREE.PlaneGeometry(meW, meH), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, roughness: 0.7, side: THREE.DoubleSide }));
  card.position.y = meH / 2; card.castShadow = true; me.add(card);
  const holoBase = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.02, 64), new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); me.add(holoBase);

  // Quadrants: i = 0 Matsya (pool, +z), 1 quadruped, 2 Vahan, 3 Vulcan, each turned a quarter further.
  const chapters: Chapter[] = [];
  chapters.push(matsyaPool(poolHolder));
  [dog, vahan, vulcan].forEach((b, j) => {
    const sector = new THREE.Group(); sector.rotation.y = -((j + 1) * Math.PI) / 2; plat.add(sector);
    const holder = new THREE.Group(); holder.position.set(0, TOP - STAND.h, 4.25); holder.scale.setScalar(0.95); sector.add(holder);
    holder.add(contactShadow(5, 0.3).translateY(STAND.h + 0.01));
    chapters.push(b(holder as unknown as THREE.Scene, v(0, STAND.h, 0)));
  });

  // ---------- control: autoplay timeline, hand-over, manual snap ----------
  const sections = [...document.querySelectorAll<HTMLElement>('[data-stop]')];
  const cap = document.querySelector<HTMLElement>('[data-autocap]')!;
  const articles = [...document.querySelectorAll<HTMLElement>('[data-chapter]')];
  const near = () => narrow() ? 1.35 : 1;
  const SHOT = {
    top: (): Shot => ({ pos: v(0, 32 * near(), 0.01), target: v(0, 0, 0) }),
    over: (): Shot => ({ pos: v(0, 9.5 * near(), 17.5 * near()), target: v(0, 1.1, 0.4) }),
    focus: (): Shot => narrow() ? { pos: v(0, 5.2, 14.5), target: v(0, 1.4, 4.4) } : { pos: v(-2.4, 3.4, 11.4), target: v(-1.5, 1.6, 4.6) },
  };
  const start = chapters.map((_, i) => -i * 1.7);           // per-robot loop start times (staggered)
  const loopP = (i: number, now: number) => { const d = chapters[i].duration ?? 4; const t = Math.max(0, now - start[i]); return Math.min(1, (t % (d + 2.2)) / d); };

  let mode: 'auto' | 'manual' = 'auto', lastInput = -1e9, autoT0 = 0;
  let angle = 0, angFrom = 0, angTo = 0, angStart = -1e9;
  const cam: Shot = SHOT.top(), from: Shot = SHOT.top(), to: Shot = SHOT.top(); let camStart = -1e9, camDur = 1.3;
  const setCam = (s: Shot, now: number, dur = 1.3) => { from.pos.copy(cam.pos); from.target.copy(cam.target); to.pos.copy(s.pos); to.target.copy(s.target); camStart = now; camDur = dur; };
  const setAngle = (a: number, now: number) => { angFrom = angle; angTo = a; angStart = now; };
  // Quadrant i faces the camera when the platform angle is i * 90 deg (mod 360). forward=true only turns one way.
  const Q = Math.PI / 2;
  const angleFor = (i: number, forward: boolean) => { const base = i * Q; let k = Math.round((angle - base) / (2 * Math.PI)); let a = base + k * 2 * Math.PI;
    if (forward) { while (a < angle - 1e-3) a += 2 * Math.PI; } else { if (a - angle > Math.PI) a -= 2 * Math.PI; if (angle - a > Math.PI) a += 2 * Math.PI; } return a; };
  let manualStop = -1;
  // Autoplay script, as a function of time since autoplay began.
  let autoStep = -1;
  const autoplay = (now: number) => {
    const t = now - autoT0;
    if (t < 1.4) { if (autoStep !== 0) { autoStep = 0; setCam(SHOT.top(), now, 0.01); } return; }
    if (t < 4.6) { if (autoStep !== 1) { autoStep = 1; setCam(SHOT.over(), now, 3.0); } return; }
    const CYCLE = 7.2, k = Math.floor((t - 4.6) / CYCLE), i = k % 4, inCycle = (t - 4.6) % CYCLE;
    const step = 2 + k * 2 + (inCycle > CYCLE - 1.4 ? 1 : 0);
    if (step !== autoStep) { autoStep = step;
      if (step % 2 === 0) { setAngle(angleFor(i, true), now); setCam(SHOT.focus(), now, 1.6); start[i] = now + 0.9; cap.innerHTML = articles[i].innerHTML; cap.dataset.chapter = articles[i].dataset.chapter; cap.classList.add('is-on'); document.documentElement.classList.add('is-focus'); }
      else if ((k + 1) % 4 === 0) { setCam(SHOT.over(), now, 1.4); cap.classList.remove('is-on'); document.documentElement.classList.remove('is-focus'); }
    }
  };
  const goManual = (now: number) => {
    if (mode === 'manual') return; mode = 'manual'; document.documentElement.dataset.mode = 'manual';
    cap.classList.remove('is-on'); document.documentElement.classList.remove('is-focus'); manualStop = -1; applyManual(now);
  };
  const applyManual = (now: number) => {
    const s = Math.min(sections.length - 1, Math.max(0, Math.round(scrollY / innerHeight)));
    if (s === manualStop) return; manualStop = s; sections.forEach((sec, j) => sec.classList.toggle('is-active', j === s));
    if (s >= 1 && s <= 4) { const i = s - 1;
      setAngle(angleFor(i, false), now); setCam(SHOT.focus(), now, 1.3); start[i] = now + 0.8; }
    else setCam(s === 0 ? SHOT.over() : SHOT.top(), now, 1.4);
  };
  const input = () => { const now = performance.now() / 1000; lastInput = now; goManual(now); };
  let moved = 0, lx = -1, ly = -1;
  addEventListener('wheel', input, { passive: true }); addEventListener('touchstart', input, { passive: true }); addEventListener('keydown', input);
  addEventListener('pointermove', (e) => { if (lx >= 0) moved += Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly); lx = e.clientX; ly = e.clientY; if (moved > 60) { moved = 0; input(); } });
  addEventListener('scroll', () => { if (mode === 'manual') applyManual(performance.now() / 1000); }, { passive: true });

  const look = new THREE.Vector2(), lookS = new THREE.Vector2(); addEventListener('pointermove', (e) => look.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5));
  const ui = articles.map((el) => ({ hud: () => [...document.querySelectorAll<HTMLElement>(`[data-chapter="${el.dataset.chapter}"] [data-hud]`)], verdict: () => [...document.querySelectorAll<HTMLElement>(`[data-chapter="${el.dataset.chapter}"] [data-verdict]`)] }));

  const frame = (now: number, draw = true) => {
    if (mode === 'auto') autoplay(now);
    else if (now - lastInput > 20 && scrollY < innerHeight * 0.5 && !FILM) { mode = 'auto'; document.documentElement.dataset.mode = 'auto'; autoT0 = now - 4.6; autoStep = 1; }
    const ka = REDUCE ? 1 : ease(Math.min(1, (now - angStart) / 1.4));
    if (!(mode === 'auto' && autoStep <= 1)) angle = lerp(angFrom, angTo, ka);
    if (mode === 'auto' && autoStep <= 1 && !REDUCE) { angle += 0.004; angFrom = angTo = angle; }
    plat.rotation.y = angle;
    const kc = REDUCE ? 1 : ease(Math.min(1, (now - camStart) / camDur));
    cam.pos.lerpVectors(from.pos, to.pos, kc); cam.target.lerpVectors(from.target, to.target, kc);
    if (!REDUCE) lookS.lerp(look, 0.05);
    camera.fov = narrow() ? 50 : 34; camera.updateProjectionMatrix();
    camera.position.copy(cam.pos); camera.position.x += lookS.x * 0.8; camera.position.y += -lookS.y * 0.4; camera.lookAt(cam.target);
    // Parth always faces the camera.
    const wp = new THREE.Vector3(); me.getWorldPosition(wp); me.rotation.y = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z) - plat.rotation.y;
    holoBase.scale.setScalar(1 + Math.sin(now * 2) * 0.04);
    chapters.forEach((c, i) => c.update(REDUCE ? 1 : loopP(i, now), REDUCE ? 0 : now));
    ui.forEach((u, i) => { const p = loopP(i, now), vals = chapters[i].hud(p);
      u.hud().forEach((e, j) => (e.textContent = vals[j % vals.length]?.toFixed(Number(e.dataset.digits ?? 1)) ?? ''));
      u.verdict().forEach((e) => (e.dataset.state = p >= 1 ? 'pass' : p > 0 ? 'run' : 'idle')); });
    edge.material.emissiveIntensity = 1.0 + Math.sin(now * 2) * 0.15;
    DECK.update(REDUCE ? 0 : now);
    if (draw) S.render();
  };

  if (FILM) {
    // __filmAuto(t): autoplay at t seconds. __filmGo(stop, t): manual stop with its test t seconds in.
    (window as any).__filmAuto = (t: number) => { mode = 'auto'; document.documentElement.dataset.mode = 'auto'; document.documentElement.classList.remove('is-focus'); autoStep = -1; autoT0 = 0; angle = angFrom = angTo = 0; for (let s = 0; s <= t; s += 0.25) frame(s, false); frame(t); };
    (window as any).__filmGo = (s: number, t: number) => { mode = 'manual'; cap.classList.remove('is-on'); document.documentElement.classList.remove('is-focus'); document.documentElement.dataset.mode = 'manual'; manualStop = -1; scrollTo(0, s * innerHeight); applyManual(-100); camStart = angStart = -1e9;
      if (s >= 1 && s <= 4) start[s - 1] = -t; frame(0); cam.pos.copy(to.pos); cam.target.copy(to.target); angle = angTo; frame(0); };
    (window as any).__filmStep = (t: number) => frame(t);  // sequential frames for video capture
    (window as any).__filmAuto(0.5); return;
  }
  autoT0 = performance.now() / 1000;
  const loop = (ms: number) => { if (!document.hidden) frame(ms / 1000); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
