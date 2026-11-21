// Concept B, "The Drawing". The whole site is one engineering drawing on a blueprint sheet. The camera
// hangs over the sheet like a drafting lamp; each scroll snap pans to the next detail callout, where
// the 3D model stands up off the paper and runs. Title block, revision table and dimension lines are
// drawn onto the sheet, so the layout itself is the drawing.
import * as THREE from 'three';
import { auv } from '../scenes/auv';
import { dog } from '../scenes/dog';
import { vahan } from '../scenes/vahan';
import { vulcan } from '../scenes/vulcan';
import { v } from '../scenes/kit';
import { stage, keyLight, stops, textPlane } from './common';

function sheetTexture() {
  const W = 4096, H = 4096, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  g.fillStyle = '#1d4f8f'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(220,235,255,.10)'; g.lineWidth = 2; for (let i = 0; i <= W; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); }
  g.strokeStyle = 'rgba(220,235,255,.22)'; g.lineWidth = 3; for (let i = 0; i <= W; i += 320) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); }
  g.strokeStyle = 'rgba(235,244,255,.85)'; g.lineWidth = 10; g.strokeRect(80, 80, W - 160, H - 160); g.lineWidth = 3; g.strokeRect(120, 120, W - 240, H - 240);
  return { c, g, W, H };
}

export function run() {
  const S = stage({ bg: 0x173f72, bloom: 0.15, exposure: 1.05, env: 0.7 });
  const { scene, camera } = S; camera.fov = 30; camera.updateProjectionMatrix();
  keyLight(scene, 0xffffff, 2.4, 30).position.set(-8, 22, 10);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1d4f8f, 0.6));

  // Sheet 60 x 60 m on the floor; drawing coordinates: 1 m = 4096/60 px.
  const { c, g, W } = sheetTexture(); const px = W / 60, X = (x: number) => (x + 30) * px, Z = (z: number) => (z + 30) * px;
  const ink = 'rgba(235,244,255,.9)';
  const callout = (x: number, z: number, w: number, d: number, label: string, dims: string) => {
    g.save(); g.setLineDash([24, 18]); g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(X(x - w / 2), Z(z - d / 2), w * px, d * px); g.restore();
    g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(X(x - w / 2), Z(z + d / 2 + 0.6)); g.lineTo(X(x + w / 2), Z(z + d / 2 + 0.6)); g.stroke();
    for (const e of [-1, 1]) { g.beginPath(); g.moveTo(X(x + e * w / 2), Z(z + d / 2 + 0.3)); g.lineTo(X(x + e * w / 2), Z(z + d / 2 + 0.9)); g.stroke(); }
    g.fillStyle = ink; g.font = '600 64px "JetBrains Mono", monospace'; g.fillText(dims, X(x) - g.measureText(dims).width / 2, Z(z + d / 2 + 1.5));
    g.font = '600 72px "JetBrains Mono", monospace'; g.fillText(label, X(x - w / 2), Z(z - d / 2 - 0.9));
    g.beginPath(); g.arc(X(x + w / 2 + 0.9), Z(z - d / 2 - 0.9), 46, 0, Math.PI * 2); g.stroke();
  };
  const P = [[-10, -9], [9, -3], [-8, 8], [10, 14]];
  callout(P[0][0], P[0][1], 6.2, 3.6, 'DETAIL A  AUV, MATSYA 5', '1750 x 780 x 640');
  callout(P[1][0], P[1][1], 6.2, 3.6, 'DETAIL B  QUADRUPED', 'RL IN ISAAC GYM');
  callout(P[2][0], P[2][1], 6.2, 3.6, 'DETAIL C  VAHAN AGV', 'PAYLOAD 500 KG');
  callout(P[3][0], P[3][1], 6.2, 3.6, 'DETAIL D  VULCAN STOW', 'FORCE-SENSING EOAT');
  // Leader path joining the details.
  g.save(); g.strokeStyle = 'rgba(235,244,255,.45)'; g.lineWidth = 3; g.setLineDash([10, 14]); g.beginPath(); g.moveTo(X(-20), Z(-20)); P.forEach(([x, z]) => g.lineTo(X(x), Z(z))); g.lineTo(X(22), Z(24)); g.stroke(); g.restore();
  // Title and revision blocks.
  g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(X(-27), Z(-27), 22 * px, 9 * px); g.fillStyle = ink;
  g.font = '700 240px "General Sans", sans-serif'; g.fillText('PARTH', X(-26), Z(-22.6)); g.fillText('VINOD PATIL', X(-26), Z(-19.3));
  g.font = '500 80px "JetBrains Mono", monospace'; g.fillText('ROBOTICS ENGINEER · AMAZON ROBOTICS', X(-26), Z(-18.4));
  g.strokeRect(X(13), Z(21), 14 * px, 6 * px); g.font = '600 70px "JetBrains Mono", monospace';
  ['DRAWN BY   KIRO (AI AGENT)', 'CHECKED    P. V. PATIL', 'SHEET      1 OF 1', 'REV        2026'].forEach((t, i) => g.fillText(t, X(13.6), Z(22.4 + i * 1.3)));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
  sheet.receiveShadow = true; scene.add(sheet);
  document.fonts?.ready.then(() => { tex.needsUpdate = true; });

  const chapters = [auv, dog, vahan, vulcan].map((b, i) => b(scene, v(P[i][0], 0, P[i][1])));
  const D = stops({
    camera, chapters, byStop: [[], [0], [1], [2], [3], []],
    shot: (i) => {
      if (i === 0) return { pos: v(-12, 26, 2), target: v(-14, 0, -20) };
      if (i === 5) return { pos: v(4, 58, 18), target: v(2, 0, 2) };
      const [x, z] = P[i - 1]; return { pos: v(x + 3.5, 10.5, z + 11.5), target: v(x + 0.6, 0.6, z - 0.4) };
    },
    move: 1.4,
  });
  void textPlane; D.start(S.render);
}
