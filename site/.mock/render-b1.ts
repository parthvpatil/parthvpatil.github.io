// Offline studio still of the Unitree B1 on a transparent background (public/studio/b1-stage.webp).
// Uses the same setup as the live stage so the two match exactly. Built by .mock/render.mjs.
import * as THREE from 'three';
import { b1Studio, STILL } from '../src/studio/b1-studio';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(2); renderer.setSize(STILL.w, STILL.h);
document.body.style.margin = '0'; document.body.appendChild(renderer.domElement);
const s = b1Studio(renderer);
s.ready.then(() => { s.render(); (window as unknown as { __done: boolean }).__done = true; });
