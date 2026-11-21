// Offline studio still of the Vulcan-style arm on a transparent background (public/studio/vulcan-stage.webp).
// Uses the same setup as the live stage so the two match exactly. Built by .mock/render.mjs.
import * as THREE from 'three';
import { vulcanStudio, STILL } from '../src/studio/vulcan';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(2); renderer.setSize(STILL.w, STILL.h);
document.body.style.margin = '0'; document.body.appendChild(renderer.domElement);
const s = vulcanStudio(renderer);
s.ready.then(() => { s.render(); (window as unknown as { __done: boolean }).__done = true; });
