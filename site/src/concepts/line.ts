// Concept D, "The Line". A side-on production line. Vertical scroll drives the camera sideways along
// it; each project is a test cell with a scanning arch that sweeps a light curtain over it as you pass,
// and a counter on the back wall ticks up. Scroll is continuous: each cell's test is scrubbed by how
// far through the cell you are, so you can rewind a test by scrolling back.
import * as THREE from 'three';
import { auv } from '../scenes/auv';
import { dog } from '../scenes/dog';
import { vahan } from '../scenes/vahan';
import { vulcan } from '../scenes/vulcan';
import { v, mesh, rbox, seg, lerp, STAND, stand } from '../scenes/kit';
import { stage, keyLight, textPlane, FILM, REDUCE } from './common';

const GAP = 11;

export function run() {
  const S = stage({ bg: 0x111317, fog: 0.03, bloom: 0.3 });
  const { scene, camera } = S; camera.fov = 30; camera.updateProjectionMatrix();
  const key = keyLight(scene, 0xfff1e0, 1.8, 14);
  scene.add(new THREE.HemisphereLight(0xdfe7ff, 0x0b0d10, 0.35));
  const X0 = -14, X1 = GAP * 5 + 10;

  const floor = mesh(new THREE.PlaneGeometry(X1 - X0 + 40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.8 }), false, true); floor.position.x = (X0 + X1) / 2; scene.add(floor);
  const wall = mesh(new THREE.PlaneGeometry(X1 - X0 + 40, 12), new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: 0.95 }), false, true); wall.position.set((X0 + X1) / 2, 6, -5); scene.add(wall);
  // Wall graphics: the name painted large at the start, stripe running the length, cell numbers.
  const name = textPlane([{ text: 'PARTH', font: '800 300px "General Sans", sans-serif', color: '#ece9e2', y: 0.02 }, { text: 'VINOD PATIL', font: '800 300px "General Sans", sans-serif', color: '#ece9e2', y: 0.44 }], 13, 6.5);
  name.position.set(-1.5, 4.0, -4.95); name.scale.setScalar(0.66); scene.add(name);
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 + 40, 0.35), new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.6 })); stripe.position.set((X0 + X1) / 2, 1.1, -4.94); scene.add(stripe);
  // Overhead gantry rail with lamps along the whole line.
  const rail = mesh(new THREE.BoxGeometry(X1 - X0 + 40, 0.3, 0.3), new THREE.MeshStandardMaterial({ color: 0x2a3038, metalness: 0.6, roughness: 0.4 })); rail.position.set((X0 + X1) / 2, 6.4, 0.5); scene.add(rail);
  for (let x = X0; x < X1 + 10; x += 5.5) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.3), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xfff1d6, emissiveIntensity: 2.5 })); l.position.set(x, 6.22, 0.5); scene.add(l); }
  // Belt across the foreground with totes, all the way along.
  const belt = mesh(new THREE.BoxGeometry(X1 - X0 + 40, 0.1, 0.8), new THREE.MeshStandardMaterial({ color: 0x0f1114, roughness: 0.8 })); belt.position.set((X0 + X1) / 2, 0.55, 3.4); scene.add(belt);
  const TOTES = 30, totes = new THREE.InstancedMesh(rbox(0.6, 0.3, 0.45, 0.04), new THREE.MeshStandardMaterial({ color: 0x2b62a8, roughness: 0.55 }), TOTES); scene.add(totes);

  // Cells with a scanning arch each.
  const builders = [auv, dog, vahan, vulcan];
  const curtains: THREE.Mesh[] = [];
  const chapters = builders.map((b, i) => {
    const x = GAP * (i + 1);
    const s = stand(); s.group.position.set(x, 0, 0); scene.add(s.group);
    const arch = new THREE.Group(); arch.position.x = x; scene.add(arch);
    for (const dz of [-1.9, 1.9]) arch.add(mesh(rbox(0.25, 4.4, 0.25, 0.04), new THREE.MeshStandardMaterial({ color: 0x2a3038, metalness: 0.6, roughness: 0.4 })).translateY(2.2).translateZ(dz).translateX(-2.6));
    arch.add(mesh(rbox(0.3, 0.3, 4.1, 0.04), new THREE.MeshStandardMaterial({ color: 0x2a3038, metalness: 0.6, roughness: 0.4 })).translateY(4.45).translateX(-2.6));
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.1), new THREE.MeshBasicMaterial({ color: 0xa3e635, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    curtain.rotation.y = Math.PI / 2; curtain.position.set(-2.6, 2.2, 0); arch.add(curtain); curtains.push(curtain);
    const label = textPlane([{ text: `CELL 0${i + 1}`, font: '700 120px "JetBrains Mono", monospace', color: 'rgba(245,197,24,.85)', y: 0.15 }], 3.4, 0.9);
    label.position.set(x - 3.2, 3.3, -4.93); scene.add(label);
    return b(scene, v(x, STAND.h, 0));
  });
  const end = textPlane([{ text: 'ALL TESTS', font: '800 200px "General Sans", sans-serif', color: '#ece9e2', y: 0.05 }, { text: 'PASS', font: '800 260px "General Sans", sans-serif', color: '#a3e635', y: 0.45 }], 9, 5);
  end.position.set(GAP * 5 + 1.5, 3.9, -4.95); end.scale.setScalar(0.8); scene.add(end);

  const sections = [...document.querySelectorAll<HTMLElement>('[data-stop]')];
  const scrollPos = () => { const tot = document.documentElement.scrollHeight - innerHeight; return tot > 0 ? (scrollY / tot) * (sections.length - 1) : 0; };
  let sD = 0; const tmp = new THREE.Matrix4();
  const look = new THREE.Vector2(), lookS = new THREE.Vector2(); addEventListener('pointermove', (e) => look.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5));
  const frame = (now: number, s: number) => {
    sD = REDUCE || FILM ? s : lerp(sD, s, 0.08); lookS.lerp(look, 0.05);
    const x = sD * GAP;
    camera.position.set(x + lookS.x * 0.8, 3.8 - lookS.y * 0.4, 14.5); camera.lookAt(x, 1.9, 0);
    key.position.set(x + 4, 12, 8); key.target.position.set(x, 0, 0);
    chapters.forEach((c, i) => { const p = REDUCE ? 1 : Math.min(1, Math.max(0, (sD - (i + 1) + 0.6) / 0.7)); c.update(p, now);
      curtains[i].position.x = lerp(-2.6, 2.6, seg(p, 0, 0.35)) ; curtains[i].material.opacity = p > 0 && p < 0.4 ? 0.22 : 0.06; });
    for (let i = 0; i < TOTES; i++) { const L = X1 - X0 + 30; totes.setMatrixAt(i, tmp.makeTranslation(X0 - 10 + (((i * 2.7 + now * 0.8) % L) + L) % L, 0.75, 3.4)); }
    totes.instanceMatrix.needsUpdate = true;
    const cur = Math.round(sD); sections.forEach((sec, j) => sec.classList.toggle('is-active', j === cur));
    S.render();
  };
  if (FILM) { (window as any).__filmGo = (i: number, t: number) => frame(t, i); (window as any).__filmGo(0, 3); return; }
  const loop = (ms: number) => { frame(ms / 1000, scrollPos()); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
