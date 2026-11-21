// Close-up studio render of the stylised Parth figure, for checking the likeness.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { parthFigure } from '../src/studio/people';
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(2); r.setSize(900, 1100); r.setClearColor(0xffffff, 1);
r.toneMapping = THREE.ACESFilmicToneMapping; document.body.style.margin = '0'; document.body.appendChild(r.domElement);
const s = new THREE.Scene(); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.6;
s.add(new THREE.HemisphereLight(0xffffff, 0xe8e8ec, 0.9)); const k = new THREE.DirectionalLight(0xffffff, 1.6); k.position.set(2, 4, 3); s.add(k);
const P = parthFigure(); P.root.rotation.y = -0.35; P.head.rotation.y = 0.25; s.add(P.root);
const cam = new THREE.PerspectiveCamera(26, 900 / 1100, 0.05, 20);
const full = new URLSearchParams(location.search).has('full');
if (full) { cam.position.set(0.6, 1.2, 4.6); cam.lookAt(0, 0.95, 0); } else { cam.position.set(0.25, 1.75, 0.9); cam.lookAt(0, 1.62, 0); }
r.render(s, cam); (window as unknown as { __done: boolean }).__done = true;
