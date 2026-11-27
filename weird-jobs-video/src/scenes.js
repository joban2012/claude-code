// Scene registry: one builder per id in config.js SCENES.
export { preload } from './scenes/fonts.js';
export { intro } from './scenes/intro.js';
import * as THREE from 'three';
export function placeholder() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x111111);
  const camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 100);
  return { scene, camera, update() {} };
}
export { gong } from './scenes/gong.js';
export { knocker } from './scenes/knocker.js';
export { leech } from './scenes/leech.js';
export { groom } from './scenes/groom.js';
export { turnspit } from './scenes/turnspit.js';
export { pure } from './scenes/pure.js';
export { lamp } from './scenes/lamp.js';
export { outro } from './scenes/outro.js';
