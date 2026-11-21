// Unitree B1 assembled from the official meshes (unitreerobotics/unitree_ros, BSD-3) and the joint
// offsets in b1.urdf. The tree is built in the URDF frame (x forward, y left, z up, metres) inside a
// wrapper rotated into three.js Y-up. Joint angles follow the URDF convention: thigh and calf pitch
// about the link's +y axis; thigh > 0 swings the foot backward, calf < 0 folds the shin forward.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { model } from './assets';

export type B1Leg = { thigh: THREE.Group; calf: THREE.Group; front: boolean };
export type B1 = { root: THREE.Group; legs: B1Leg[]; ready: Promise<void> };

const HIP_X = 0.3455, HIP_Y = 0.072, THIGH_Y = 0.12675, LINK = 0.35;
/** Body height above the ground (m) for a given thigh/calf pose, foot sphere included. */
export const b1Height = (thigh: number, calf: number) => LINK * Math.cos(thigh) + LINK * Math.cos(thigh + calf) + 0.03;

export function buildB1(): B1 {
  const root = new THREE.Group();
  const urdf = new THREE.Group(); urdf.rotation.x = -Math.PI / 2; root.add(urdf);
  const shell = new THREE.MeshStandardMaterial({ color: 0x30343a, roughness: 0.42, metalness: 0.55 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.55, metalness: 0.35 });
  const foot = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 });
  const part = (file: string, mat: THREE.Material, parent: THREE.Object3D, rpy: [number, number, number] = [0, 0, 0]) =>
    model(`b1/${file}.glb`).then((g) => {
      g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry = toCreasedNormals(m.geometry, THREE.MathUtils.degToRad(35)); m.material = mat; } });
      g.rotation.set(...rpy, 'ZYX'); parent.add(g);
    });
  const jobs: Promise<void>[] = [part('trunkb', shell, urdf)];
  const legs: B1Leg[] = [];
  // [name, x sign, y sign, hip visual rpy, thigh mesh]
  for (const [fx, fy, rpy, thighMesh] of [
    [1, -1, [Math.PI, 0, 0], 'thigh_mirrorb'], [1, 1, [0, 0, 0], 'thighb'],
    [-1, -1, [Math.PI, Math.PI, 0], 'thigh_mirrorb'], [-1, 1, [0, Math.PI, 0], 'thighb'],
  ] as const) {
    const hip = new THREE.Group(); hip.position.set(fx * HIP_X, fy * HIP_Y, 0); urdf.add(hip);
    const thigh = new THREE.Group(); thigh.position.set(0, fy * THIGH_Y, 0); hip.add(thigh);
    const calf = new THREE.Group(); calf.position.set(0, 0, -LINK); thigh.add(calf);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.035, 24, 16), foot); toe.position.z = -LINK; toe.castShadow = true; calf.add(toe);
    jobs.push(part('hipb', dark, hip, [...rpy] as [number, number, number]), part(thighMesh, shell, thigh), part('calfb', dark, calf));
    legs.push({ thigh, calf, front: fx > 0 });
  }
  return { root, legs, ready: Promise.all(jobs).then(() => undefined) };
}
