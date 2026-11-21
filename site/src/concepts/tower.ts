// Concept C, "The Dive". The site is a cut-away building, like a dollhouse cross-section. You start on
// the roof and scroll DOWN through the floors, one project per floor, each lit in its own colour,
// ending in a flooded basement test tank where Matsya sinks. Scroll is continuous and scrubs each
// floor's test as you pass it; a lift cab rides the shaft beside you.
import * as THREE from 'three';
import { auv } from '../scenes/auv';
import { dog } from '../scenes/dog';
import { vahan } from '../scenes/vahan';
import { vulcan } from '../scenes/vulcan';
import { v, mesh, rbox, seg, lerp, ease } from '../scenes/kit';
import { stage, keyLight, textPlane, FILM, REDUCE } from './common';

const FH = 5.6, W = 11.5, DEP = 6;   // floor height, width, depth

export function run() {
  const S = stage({ bg: 0x0c1016, fog: 0.012, bloom: 0.3 });
  const { scene, camera } = S; camera.fov = 38; camera.updateProjectionMatrix();
  const key = keyLight(scene, 0xffffff, 1.1, 18);
  scene.add(new THREE.HemisphereLight(0xc6d6ff, 0x0b0d12, 0.3));

  // Floors from the top: roof (y = 4FH), Vulcan, Vahan, quadruped, basement tank (y = 0).
  const levels = [4, 3, 2, 1, 0].map((n) => n * FH);
  const tints = [0x9ec5ff, 0xffd49a, 0xb6ffcf, 0xffb3a3, 0x6fe3ff];
  const concrete = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.9 });
  const wallM = (c: number) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.18), roughness: 0.95 });
  const building = new THREE.Group(); scene.add(building);
  levels.forEach((y, i) => {
    const slab = mesh(rbox(W + 0.6, 0.45, DEP + 0.4, 0.04), concrete, true, true); slab.position.set(0, y - 0.225, 0); building.add(slab);
    if (i === 0) return;
    const back = mesh(new THREE.PlaneGeometry(W, FH - 0.45), wallM(tints[i]), false, true); back.position.set(0, y + (FH - 0.45) / 2, -DEP / 2); building.add(back);
    for (const s of [-1, 1]) { const side = mesh(new THREE.BoxGeometry(0.3, FH, DEP), concrete); side.position.set(s * (W / 2 + 0.15), y + FH / 2 - 0.2, 0); building.add(side); }
    const strip = new THREE.Mesh(new THREE.BoxGeometry(W - 1, 0.06, 0.2), new THREE.MeshStandardMaterial({ color: 0, emissive: tints[i], emissiveIntensity: 2.2 }));
    strip.position.set(0, y + FH - 0.55, -DEP / 2 + 0.6); building.add(strip);
    const l = new THREE.PointLight(tints[i], 30, 12, 1.6); l.position.set(0, y + FH - 1.2, 1); building.add(l);
    const num = textPlane([{ text: `L${String(4 - i).padStart(2, '0')}`, font: '700 220px "JetBrains Mono", monospace', color: 'rgba(255,255,255,.08)', y: 0.1 }], 4, 2);
    num.position.set(-W / 2 + 2.4, y + FH - 2, -DEP / 2 + 0.02); building.add(num);
  });
  // Roof: sky backdrop, parapet, a sign with the name, a mast with a blinking light.
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), new THREE.MeshBasicMaterial({ color: 0x1a2a44, fog: false })); sky.position.set(0, levels[0] + 12, -30); scene.add(sky);
  const sign = textPlane([{ text: 'PARTH VINOD PATIL', font: '700 120px "General Sans", sans-serif', color: '#ece9e2', y: 0.15 }, { text: 'ROBOTICS ENGINEER · AMAZON ROBOTICS', font: '500 46px "JetBrains Mono", monospace', color: 'rgba(163,230,53,.9)', y: 0.66 }], 10, 2.2);
  sign.position.set(-0.8, levels[0] + 4.3, -1.5); scene.add(sign);
  const signFrame = mesh(rbox(10.3, 0.12, 0.12, 0.02), concrete); signFrame.position.set(-0.8, levels[0] + 3.15, -1.5); scene.add(signFrame);
  const mast = mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 8), concrete); mast.position.set(5.2, levels[0] + 2, -2); scene.add(mast);
  const blink = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xff3b30, emissiveIntensity: 4 })); blink.position.set(5.2, levels[0] + 4.1, -2); scene.add(blink);
  // Lift shaft + cab on the right.
  const shaft = mesh(new THREE.BoxGeometry(2.2, levels[0] + FH, 0.1), concrete); shaft.position.set(W / 2 + 1.5, (levels[0] + FH) / 2, -1); building.add(shaft);
  const cab = new THREE.Group(); cab.add(mesh(rbox(1.9, 2.6, 1.6, 0.05), new THREE.MeshPhysicalMaterial({ color: 0xc9ced4, metalness: 0.8, roughness: 0.3 })));
  cab.add(new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.04, 1.62), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xa3e635, emissiveIntensity: 2 })).translateY(1.32));
  cab.position.set(W / 2 + 1.5, 0, 0); scene.add(cab);

  const holder = (y: number) => { const h = new THREE.Group(); h.position.set(0, y, 0.6); h.scale.setScalar(1.15); scene.add(h); return h as unknown as THREE.Scene; };
  const chapters = [vulcan(holder(levels[1]), v(0, 0, 0)), vahan(holder(levels[2]), v(0, 0, 0)), dog(holder(levels[3]), v(0, 0, 0)), auv(holder(levels[4]), v(0, 0, 0))];

  // Scroll: section i (0 = roof .. 4 = basement, 5 = end) maps to a camera height; scrubbed and damped.
  const sections = [...document.querySelectorAll<HTMLElement>('[data-stop]')];
  const yFor = (s: number) => { const i = Math.min(4, Math.floor(s)), f = s - Math.floor(s); return lerp(levels[i], levels[Math.min(4, i + 1)], ease(seg(f, 0.55, 1))); };
  let s = 0, sDamp = 0;
  const scrollPos = () => { const tot = document.documentElement.scrollHeight - innerHeight; return tot > 0 ? (scrollY / tot) * (sections.length - 1) : 0; };
  const look = new THREE.Vector2(), lookS = new THREE.Vector2(); addEventListener('pointermove', (e) => look.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5));
  const frame = (now: number, target: number) => {
    s = target; sDamp = REDUCE || FILM ? s : lerp(sDamp, s, 0.08); lookS.lerp(look, 0.05);
    const y = yFor(Math.min(sDamp, 4.999));
    const end = seg(sDamp, 4.4, 5);
    const roof = 1 - seg(sDamp, 0.2, 0.8);
    camera.position.set(lookS.x * 1.2 + lerp(0, 3, end) - roof * 1.5, y + 2.6 - lookS.y * 0.5 + end * 4 + roof * 1.5, 12.8 + end * 9); camera.lookAt(-roof * 1.5, y + 1.9 - end * 2 + roof * 1.8, 0);
    key.position.set(6, y + 12, 10); key.target.position.set(0, y, 0);
    cab.position.y = y + 0.05;
    chapters.forEach((c, i) => c.update(REDUCE ? 1 : Math.min(1, Math.max(0, (sDamp - (i + 1) + 0.45) / 0.85)), now));
    blink.material.emissiveIntensity = (now % 1.2) < 0.15 ? 6 : 0.3;
    const cur = Math.round(sDamp); sections.forEach((sec, j) => sec.classList.toggle('is-active', j === cur));
    S.render();
  };
  if (FILM) { (window as any).__filmGo = (i: number, t: number) => frame(t, i + (i >= 1 && i <= 4 ? 0.35 : 0)); (window as any).__filmGo(0, 3); return; }
  const loop = (ms: number) => { frame(ms / 1000, scrollPos()); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
