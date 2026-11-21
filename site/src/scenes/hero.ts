// Page 0: the hero is part of the same hall. Talk photos stand on a test stand as cut-out standees,
// with the lecture-hall photo projected on a screen behind them.
import * as THREE from 'three';
import { mesh, rbox, contactShadow, STAND } from './kit';

export function hero(world: THREE.Scene, origin: THREE.Vector3, imgs: { podium: string; icse: string; banner: string }) {
  const g = new THREE.Group(); g.position.copy(origin); world.add(g);
  const loader = new THREE.TextureLoader();
  const tex = (src: string) => { const t = loader.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  // Projection screen: the banner, dimmed like a projector in a dark room, fading at the edges.
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 128;
  const sg = sc.getContext('2d')!; const gr = sg.createLinearGradient(0, 0, 512, 0);
  gr.addColorStop(0, '#000'); gr.addColorStop(0.12, '#fff'); gr.addColorStop(0.88, '#fff'); gr.addColorStop(1, '#000'); sg.fillStyle = gr; sg.fillRect(0, 0, 512, 128);
  const vg = sg.createLinearGradient(0, 0, 0, 128); vg.addColorStop(0, 'rgba(0,0,0,1)'); vg.addColorStop(0.15, 'rgba(0,0,0,0)'); vg.addColorStop(0.8, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,1)');
  sg.globalCompositeOperation = 'source-over'; sg.fillStyle = vg; sg.fillRect(0, 0, 512, 128);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), new THREE.MeshBasicMaterial({ map: tex(imgs.banner), alphaMap: new THREE.CanvasTexture(sc), transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
  screen.position.set(-0.6, 2.4, -2.6); g.add(screen);

  // Standees: the photo on a thin backing with a foot, standing on the stand.
  const standee = (src: string, h: number, aspect: number, x: number, z: number, ry: number) => {
    const s = new THREE.Group(); const w = h * aspect;
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(src), transparent: true, alphaTest: 0.35, roughness: 0.75, side: THREE.DoubleSide }));
    ph.position.y = h / 2 + 0.02; ph.castShadow = true; s.add(ph);
    const foot = mesh(rbox(w * 0.5, 0.03, 0.22, 0.01), new THREE.MeshStandardMaterial({ color: 0x0f1114, roughness: 0.4, metalness: 0.6 })); foot.position.y = 0.015; s.add(foot);
    s.position.set(x, STAND.h, z); s.rotation.y = ry; g.add(s);
    const sh = contactShadow(w * 1.1, 0.5); sh.position.set(x, STAND.h + 0.003, z); g.add(sh);
    return s;
  };
  const a = standee(imgs.icse, 2.05, 540 / 578, 0.75, 0.25, -0.18);
  const b = standee(imgs.podium, 1.85, 687 / 728, -1.15, -0.45, 0.22);
  return { group: g, update(t: number) { a.rotation.y = -0.18 + Math.sin(t * 0.35) * 0.03; b.rotation.y = 0.22 + Math.sin(t * 0.3 + 1) * 0.03; } };
}
