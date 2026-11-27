// Typeface fonts for 3D text, loaded once before rendering.
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
export const fonts = {};
export async function preload() {
  const l = new FontLoader();
  fonts.optimer = await l.loadAsync('/node_modules/three/examples/fonts/optimer_bold.typeface.json');
  fonts.helv = await l.loadAsync('/node_modules/three/examples/fonts/helvetiker_bold.typeface.json');
}
