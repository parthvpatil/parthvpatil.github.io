// One studio setup for the Unitree B1, shared by the offline still (.mock/render-b1.ts) and the live
// stage on the Studio page. Same lights, environment, camera and pose, so the 3D canvas lines up
// pixel for pixel with the 2D still it replaces.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildB1 } from '../scenes/b1';

export const STILL = { w: 1600, h: 1100, yaw: -0.65 };

export function b1Studio(renderer: THREE.WebGLRenderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.9;
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2, 3, 2.5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfe8ff, 1.4); rim.position.set(-3, 2, -2); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(22, STILL.w / STILL.h, 0.05, 50);
  const b1 = buildB1(); scene.add(b1.root); b1.root.rotation.y = STILL.yaw; b1.root.position.y = 0.55;
  const home = { pos: new THREE.Vector3(), target: new THREE.Vector3() };

  /** The still's pose: standing, front-left leg a little forward. */
  const stand = () => b1.legs.forEach((l, i) => { l.thigh.rotation.y = i === 1 ? 0.55 : 0.75; l.calf.rotation.y = i === 1 ? -1.35 : -1.5; });
  stand();
  const ready = b1.ready.then(() => {
    const box = new THREE.Box3().setFromObject(b1.root), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()).length();
    home.pos.set(c.x + 0.2 * s, c.y + 0.26 * s, c.z + 1.6 * s); home.target.copy(c);
    cam.position.copy(home.pos); cam.lookAt(home.target);
  });

  /**
   * Pose for scroll progress k in [0, 1] after the 2D->3D hand-off, at time t (s).
   * 0..0.45 trot in place, 0.45..1 settle and use the front-left leg as an arm (the RL project).
   */
  const pose = (k: number, t: number) => {
    const trot = Math.min(1, k / 0.15) * (1 - THREE.MathUtils.smoothstep(k, 0.4, 0.5));
    const arm = THREE.MathUtils.smoothstep(k, 0.45, 0.6);
    b1.legs.forEach((l, i) => {
      const ph = t * 7 + (i === 1 || i === 2 ? Math.PI : 0), lift = Math.max(0, Math.cos(ph));
      const baseT = i === 1 ? 0.55 : 0.75, baseC = i === 1 ? -1.35 : -1.5;
      let th = baseT + trot * (Math.sin(ph) * 0.22 - lift * 0.2), ca = baseC + trot * (-lift * 0.5);
      if (i === 1) { th = THREE.MathUtils.lerp(th, -0.9 + Math.sin(t * 2.2) * 0.18, arm); ca = THREE.MathUtils.lerp(ca, -0.7 + Math.sin(t * 2.2 + 1) * 0.25, arm); }
      if (i !== 1) th += arm * 0.08; // shift weight back onto three legs
      l.thigh.rotation.y = th; l.calf.rotation.y = ca;
    });
    b1.root.rotation.z = arm * 0.05; b1.root.position.y = 0.55 + trot * Math.abs(Math.sin(t * 7)) * 0.008;
    // A slow orbit so it reads as 3D once the still is gone.
    const orbit = -THREE.MathUtils.smoothstep(k, 0.05, 1) * 0.35; // turn toward the camera so the raised leg stays in frame
    const off = home.pos.clone().sub(home.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), orbit);
    cam.position.copy(home.target).add(off); cam.lookAt(home.target);
  };
  return { scene, cam, b1, home, ready, stand, pose, render: () => renderer.render(scene, cam) };
}
