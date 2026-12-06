// Figures for the hero lecture hall. The audience are faceless mannequins in light greys; the
// presenter is a stylised likeness of Parth built from his reference photo (profile.png): dark
// swept-up hair, aviator sunglasses, short beard, black turtleneck, blue jeans, a watch on the left
// wrist. Units: metres, +y up, the figure faces +z.
import * as THREE from 'three';

const ORANGE = 0xff5f00, INK = 0x1d1d1f;
const mat = (color: number, rough = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

export type Figure = { root: THREE.Group; head: THREE.Object3D; armL?: THREE.Group; armR?: THREE.Group; foreL?: THREE.Group; foreR?: THREE.Group; legL?: THREE.Group; legR?: THREE.Group };

/** A two-segment arm hanging from a shoulder at (x, y). Returns the shoulder and elbow pivots. */
function arm(parent: THREE.Object3D, x: number, y: number, sleeve: THREE.Material, skin: THREE.Material, r = 0.055) {
  const sh = new THREE.Group(); sh.position.set(x, y, 0); parent.add(sh);
  const up = mesh(new THREE.CapsuleGeometry(r, 0.24, 6, 16), sleeve); up.position.y = -0.16; sh.add(up);
  const fore = new THREE.Group(); fore.position.y = -0.31; sh.add(fore);
  const lo = mesh(new THREE.CapsuleGeometry(r * 0.88, 0.2, 6, 16), sleeve); lo.position.y = -0.12; fore.add(lo);
  const hand = mesh(new THREE.SphereGeometry(r * 0.95, 20, 14), skin); hand.scale.set(0.8, 1.15, 0.6); hand.position.y = -0.3; fore.add(hand);
  return { sh, fore, lo };
}

/** Anonymous figure: capsule torso, sphere head, no face. Seated figures have no visible legs. */
export function mannequin(color: number, standing: boolean): Figure {
  const root = new THREE.Group(), m = mat(color, 0.55), dark = mat(0xb9bac0, 0.6);
  const torso = mesh(new THREE.CapsuleGeometry(0.19, 0.42, 6, 20), m); torso.position.y = standing ? 1.12 : 0.62; torso.scale.z = 0.72; root.add(torso);
  const head = mesh(new THREE.SphereGeometry(0.13, 32, 20), m); head.position.y = standing ? 1.62 : 1.12; root.add(head);
  const neck = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 16), dark); neck.position.y = head.position.y - 0.15; root.add(neck);
  const L = arm(root, -0.24, torso.position.y + 0.2, m, m), R = arm(root, 0.24, torso.position.y + 0.2, m, m);
  if (!standing) for (const s of [L, R]) { s.sh.rotation.x = -0.9; s.fore.rotation.x = -0.6; }
  return { root, head, armL: L.sh, armR: R.sh, foreL: L.fore, foreR: R.fore };
}

/** Stylised Parth: 1.78 m, built to read at lecture-hall distance. */
export function parthFigure(): Figure {
  const root = new THREE.Group();
  const skin = mat(0x9a6143, 0.55), hairM = mat(0x16110e, 0.85), knit = mat(0x15161b, 0.9), denim = mat(0x3d5677, 0.8),
    shoe = mat(0x2a2522, 0.6), lens = mat(0x1f3550, 0.05, { metalness: 0.6, envMapIntensity: 1.4 }), gold = mat(0xc9a86a, 0.25, { metalness: 1 }), steel = mat(0x9aa0a6, 0.3, { metalness: 1 });

  // legs: jeans with a slight taper, dark shoes
  const leg = (side: number) => { const hip = new THREE.Group(); hip.position.set(side * 0.1, 0.92, 0); root.add(hip);
    const thigh = mesh(new THREE.CapsuleGeometry(0.078, 0.36, 6, 16), denim); thigh.position.y = -0.22; hip.add(thigh);
    const shin = mesh(new THREE.CapsuleGeometry(0.066, 0.36, 6, 16), denim); shin.position.y = -0.62; hip.add(shin);
    const foot = mesh(new THREE.CapsuleGeometry(0.05, 0.13, 4, 12), shoe); foot.rotation.x = Math.PI / 2; foot.position.set(0, -0.86, 0.05); hip.add(foot);
    return hip; };
  const legL = leg(-1), legR = leg(1);
  // torso: black turtleneck, slightly broader at the chest, a rolled collar
  const torso = mesh(new THREE.CapsuleGeometry(0.17, 0.4, 8, 24), knit); torso.position.y = 1.2; torso.scale.set(1.08, 1, 0.68); root.add(torso);
  const hips = mesh(new THREE.CapsuleGeometry(0.15, 0.08, 6, 20), denim); hips.position.y = 0.94; hips.scale.set(1.05, 1, 0.66); root.add(hips);
  // turtleneck: the collar rolls up over the neck
  const collar = mesh(new THREE.CylinderGeometry(0.062, 0.078, 0.12, 28), knit); collar.position.y = 1.545; root.add(collar);
  const neck = mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.08, 20), skin); neck.position.y = 1.61; root.add(neck);
  const roll = mesh(new THREE.TorusGeometry(0.066, 0.014, 10, 32), knit); roll.rotation.x = Math.PI / 2; roll.position.y = 1.6; root.add(roll);
  // arms; a steel watch on the left wrist
  const L = arm(root, -0.215, 1.42, knit, skin, 0.05), R = arm(root, 0.215, 1.42, knit, skin, 0.05);
  for (const sgn of [-1, 1]) { const delt = mesh(new THREE.SphereGeometry(0.065, 20, 14), knit); delt.position.set(sgn * 0.2, 1.42, 0); delt.scale.set(1, 0.85, 0.8); root.add(delt); }
  const watch = mesh(new THREE.TorusGeometry(0.05, 0.014, 10, 28), steel); watch.rotation.x = Math.PI / 2; watch.position.y = -0.22; L.fore.add(watch);
  const face = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 24), mat(INK, 0.3)); face.rotation.z = Math.PI / 2; face.position.set(-0.05, -0.22, 0); L.fore.add(face);

  // head: slightly long oval, ears, swept-up hair, aviators, moustache and short beard
  const head = new THREE.Group(); head.position.y = 1.725; root.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.1, 40, 28), skin); skull.scale.set(0.92, 1.18, 1.0); head.add(skull);
  for (const s of [-1, 1]) { const ear = mesh(new THREE.SphereGeometry(0.025, 16, 12), skin); ear.scale.set(0.5, 1, 0.8); ear.position.set(s * 0.093, 0, -0.005); head.add(ear); }
  const nose = mesh(new THREE.ConeGeometry(0.016, 0.045, 12), skin); nose.rotation.x = Math.PI / 2 + 0.25; nose.position.set(0, -0.005, 0.104); head.add(nose);
  // hair: a short cap over the back and sides, and a quiff of tufts swept up and back from the forehead
  const cap = mesh(new THREE.SphereGeometry(0.103, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.42), hairM); cap.scale.set(0.97, 1.15, 1.05); cap.rotation.x = -0.55; cap.position.set(0, 0.02, -0.012); head.add(cap);
  // volume on top, then a quiff of fine tufts swept up and back
  const mass = mesh(new THREE.SphereGeometry(0.09, 28, 18), hairM); mass.scale.set(1.0, 0.5, 1.08); mass.position.set(0, 0.105, 0.0); head.add(mass);
  const tuftG = new THREE.CapsuleGeometry(0.014, 0.06, 4, 8);
  for (let i = 0; i < 18; i++) { const x = -0.065 + (i % 7) * 0.021, row = Math.floor(i / 7), z = 0.06 - row * 0.035;
    const t = mesh(tuftG, hairM); t.position.set(x, 0.13 + row * 0.008 + Math.sin(i * 1.7) * 0.006, z); t.rotation.set(-0.95 - (i % 3) * 0.12, 0, x * -2.4); head.add(t); }
  for (const s of [-1, 1]) { const side = mesh(new THREE.SphereGeometry(0.03, 12, 10), hairM); side.scale.set(0.45, 1.1, 1.2); side.position.set(s * 0.09, 0.035, -0.015); head.add(side); }
  // aviators: two teardrop lenses, a gold bridge bar and temples
  for (const s of [-1, 1]) {
    const l = mesh(new THREE.SphereGeometry(0.03, 24, 16), lens); l.scale.set(1.15, 0.9, 0.28); l.position.set(s * 0.036, 0.018, 0.093); head.add(l);
    const rim = mesh(new THREE.TorusGeometry(0.032, 0.003, 8, 32), gold); rim.scale.set(1.15, 0.9, 1); rim.position.set(s * 0.036, 0.018, 0.097); head.add(rim);
    const temple = mesh(new THREE.BoxGeometry(0.004, 0.004, 0.1), gold); temple.position.set(s * 0.09, 0.025, 0.045); head.add(temple);
  }
  const bridge = mesh(new THREE.BoxGeometry(0.03, 0.003, 0.003), gold); bridge.position.set(0, 0.04, 0.1); head.add(bridge);
  const stache = mesh(new THREE.CapsuleGeometry(0.006, 0.04, 4, 10), hairM); stache.rotation.z = Math.PI / 2; stache.position.set(0, -0.045, 0.098); head.add(stache);
  // short beard: a thin band along the jaw and chin, front half only
  const beard = mesh(new THREE.SphereGeometry(0.101, 32, 16, Math.PI * 0.5 - 1.25, 2.5, Math.PI * 0.7, Math.PI * 0.22), mat(0x221914, 0.95)); beard.scale.set(0.95, 1.185, 1.015); head.add(beard);
  const mouth = mesh(new THREE.BoxGeometry(0.035, 0.005, 0.005), mat(0x6b3b2a, 0.6)); mouth.position.set(0, -0.062, 0.096); head.add(mouth);

  const badge = mesh(new THREE.BoxGeometry(0.07, 0.04, 0.008), mat(ORANGE, 0.4)); badge.position.set(0.085, 1.34, 0.118); root.add(badge);
  return { root, head, armL: L.sh, armR: R.sh, foreL: L.fore, foreR: R.fore, legL, legR };
}
