// Last page: paper sheets fly in and land fanned on a test stand. Each is clickable (Google Scholar).
import * as THREE from 'three';
import { STAND, ease, lerp, seg, contactShadow } from './kit';

export interface Paper { venue: string; title: string; authors: string; href: string }

function draw(c: HTMLCanvasElement, p: Paper) {
  const g = c.getContext('2d')!, W = c.width, H = c.height;
  g.fillStyle = '#f1ede4'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#6b6f75'; g.font = '500 22px "JetBrains Mono", monospace'; g.fillText(p.venue.toUpperCase(), 44, 70);
  g.fillStyle = '#15171a'; g.font = '46px "Instrument Serif", Georgia, serif';
  const words = p.title.split(' '); let line = '', y = 140;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > W - 88) { g.fillText(line, 44, y); line = w; y += 52; } else line = t; }
  g.fillText(line, 44, y); y += 46;
  g.fillStyle = '#4a4e54'; g.font = '24px "General Sans", sans-serif'; g.fillText(p.authors, 44, y); y += 46;
  g.fillStyle = 'rgba(22,24,27,.16)'; for (let i = 0; i < 14; i++) g.fillRect(44, y + i * 26, (i % 5 === 4 ? 0.6 : 1) * (W - 88), 3);
  g.fillStyle = '#2f6a06'; g.font = '600 24px "General Sans", sans-serif'; g.fillText('Read on Google Scholar  ↗', 44, H - 48);
}

export function papers(world: THREE.Scene, origin: THREE.Vector3, list: Paper[]) {
  const g = new THREE.Group(); g.position.copy(origin); world.add(g);
  const sheets = list.map((p, i) => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 800; draw(c, p);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), new THREE.MeshStandardMaterial({ map: t, color: 0xb9b5ad, roughness: 0.9, side: THREE.DoubleSide }));
    m.castShadow = true; m.userData.href = p.href; m.userData.title = p.title; g.add(m);
    return { m, c, t, p, i };
  });
  document.fonts?.ready.then(() => sheets.forEach((s) => { draw(s.c, s.p); s.t.needsUpdate = true; }));
  g.add(contactShadow(4, 0.35).translateY(STAND.h + 0.002));
  // Landing poses: leaning on a shallow easel line across the stand.
  const rest = [[-1.4, -0.28, 0.12], [0, 0.05, -0.04], [1.4, -0.18, -0.14]];
  const from = [[-4, 4.5, 3, 1.2], [1, 6, 2, -0.9], [5, 4, 3.5, 1.6]];
  let hovered: THREE.Object3D | null = null;
  return {
    group: g, targets: sheets.map((s) => s.m), duration: 3.2,
    setHover(o: THREE.Object3D | null) { hovered = o; },
    update(p: number, t: number) {
      sheets.forEach(({ m, i }) => {
        const k = ease(seg(p, i * 0.16, i * 0.16 + 0.62)), [rx, rz, rr] = rest[i], [fx, fy, fz, spin] = from[i];
        const lift = hovered === m ? 0.12 : 0;
        m.position.set(lerp(fx, rx, k), lerp(fy, STAND.h + 0.85 + lift, k) + Math.sin(k * Math.PI) * 0.6, lerp(fz, rz + 0.25, k));
        m.rotation.set(lerp(spin, -0.14, k), lerp(spin * 0.7, rr * 1.5, k), lerp(spin * 1.3, rr, k) + (k >= 1 ? Math.sin(t * 0.6 + i) * 0.01 : 0));
        m.visible = p > i * 0.16 - 0.001;
      });
    },
  };
}
