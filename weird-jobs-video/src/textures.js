// Procedural textures (color + normal + roughness) generated on canvases at startup.
import * as THREE from 'three';
import { tfbm, clamp, rng } from './util.js';

const cache = {};

function makeCanvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }

// fn(u, v) -> [r, g, b, height, rough]  (u, v in 0..1, tileable expected)
function gen(name, n, fn, { normalStrength = 2.0 } = {}) {
  const col = makeCanvas(n), nor = makeCanvas(n), rou = makeCanvas(n);
  const ci = col.getContext('2d').createImageData(n, n);
  const ni = nor.getContext('2d').createImageData(n, n);
  const ri = rou.getContext('2d').createImageData(n, n);
  const H = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = fn(x / n, y / n);
    const i = y * n + x;
    ci.data[i * 4] = clamp(o[0]) * 255; ci.data[i * 4 + 1] = clamp(o[1]) * 255; ci.data[i * 4 + 2] = clamp(o[2]) * 255; ci.data[i * 4 + 3] = 255;
    H[i] = o[3];
    const r = clamp(o[4] ?? 0.85) * 255;
    ri.data[i * 4] = ri.data[i * 4 + 1] = ri.data[i * 4 + 2] = r; ri.data[i * 4 + 3] = 255;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const h = (xx, yy) => H[((yy + n) % n) * n + ((xx + n) % n)];
    const dx = (h(x + 1, y) - h(x - 1, y)) * normalStrength * n / 256;
    const dy = (h(x, y + 1) - h(x, y - 1)) * normalStrength * n / 256;
    const l = Math.hypot(dx, dy, 1);
    const i = (y * n + x) * 4;
    ni.data[i] = (-dx / l * 0.5 + 0.5) * 255; ni.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; ni.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; ni.data[i + 3] = 255;
  }
  col.getContext('2d').putImageData(ci, 0, 0); nor.getContext('2d').putImageData(ni, 0, 0); rou.getContext('2d').putImageData(ri, 0, 0);
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  cache[name] = { map: mk(col, true), normalMap: mk(nor, false), roughnessMap: mk(rou, false) };
}

// Voronoi helpers (tileable on a grid of g cells).
function voronoi(u, v, g, seed) {
  const X = u * g, Y = v * g, ix = Math.floor(X), iy = Math.floor(Y);
  let d1 = 9, d2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ix + i, cy = iy + j;
    const wx = ((cx % g) + g) % g, wy = ((cy % g) + g) % g;
    const r = rng(wx * 7919 + wy * 104729 + seed);
    const px = cx + 0.15 + r() * 0.7, py = cy + 0.15 + r() * 0.7;
    const d = Math.hypot(X - px, Y - py);
    if (d < d1) { d2 = d1; d1 = d; id = wx * 131 + wy; } else if (d < d2) d2 = d;
  }
  return { edge: d2 - d1, d1, id };
}
const hashId = (id, k = 0) => { const s = Math.sin(id * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };

export function buildTextures() {
  gen('cobble', 512, (u, v) => {
    const vo = voronoi(u, v, 10, 3);
    const e = clamp(vo.edge * 5.0);
    const stone = Math.sqrt(e);
    const n = tfbm(u * 16, v * 16, 16, 4);
    const tint = hashId(vo.id);
    const base = 0.33 + tint * 0.18 + n * 0.12;
    const moss = clamp((1 - e) * 1.4 - 0.6) * 0.5;
    return [base * (1.02 + tint * 0.08) - moss * 0.1, base * 0.97 + moss * 0.05, base * 0.9 - moss * 0.12, stone * 0.9 + n * 0.15, 0.55 + (1 - e) * 0.4];
  }, { normalStrength: 3 });

  gen('brick', 512, (u, v) => {
    const rows = 16, cols = 8;
    const ry = v * rows, row = Math.floor(ry);
    const rx = u * cols + (row % 2) * 0.5, col = Math.floor(rx);
    const fx = rx - col, fy = ry - row;
    const m = Math.min(fx, 1 - fx) * 4, mm = Math.min(fy, 1 - fy) * 2;
    const mortar = clamp(Math.min(m, mm) * 9);
    const id = ((col % cols) + cols) % cols + row * 17;
    const n = tfbm(u * 32, v * 32, 32, 3);
    const t = hashId(id);
    const r = 0.5 + t * 0.15 + n * 0.1, g = 0.24 + t * 0.07 + n * 0.05, b = 0.18 + n * 0.05;
    const mc = 0.62 + n * 0.1;
    return [r * mortar + mc * (1 - mortar), g * mortar + mc * 0.95 * (1 - mortar), b * mortar + mc * 0.88 * (1 - mortar), mortar * 0.8 + n * 0.2, 0.8 + (1 - mortar) * 0.15];
  }, { normalStrength: 2.5 });

  gen('planks', 512, (u, v) => {
    const boards = 6, bx = u * boards, b = Math.floor(bx), fx = bx - b;
    const seam = clamp(Math.min(fx, 1 - fx) * 40);
    const off = hashId(b) * 10;
    const grain = Math.sin((v * 6 + off + tfbm(u * 8, v * 2, 8, 3) * 1.2) * 18) * 0.5 + 0.5;
    const n = tfbm(u * 20, v * 20, 20, 3);
    const t = 0.3 + hashId(b, 2) * 0.12 + grain * 0.08 + n * 0.06;
    return [t * 1.25 * seam + 0.05 * (1 - seam), t * 0.82 * seam + 0.03 * (1 - seam), t * 0.5 * seam + 0.02 * (1 - seam), seam * 0.6 + grain * 0.04, 0.7];
  }, { normalStrength: 1.2 });

  gen('plaster', 256, (u, v) => {
    const n = tfbm(u * 8, v * 8, 8, 5), d = tfbm(u * 3, v * 3, 3, 3);
    const c = 0.82 + n * 0.1 - d * 0.12;
    return [c, c * 0.95, c * 0.84, n, 0.92];
  }, { normalStrength: 1.2 });

  gen('stone', 512, (u, v) => {
    const rows = 6, ry = v * rows, row = Math.floor(ry);
    const w = 3 + (row % 3 === 0 ? 0 : 1);
    const rx = u * w + (row % 2) * 0.37, col = Math.floor(rx);
    const fx = rx - col, fy = ry - row;
    const m = clamp(Math.min(Math.min(fx, 1 - fx) * 3 * w / 4, Math.min(fy, 1 - fy)) * 18);
    const n = tfbm(u * 24, v * 24, 24, 4);
    const t = hashId(((col % w) + w) % w + row * 13);
    const c = 0.45 + t * 0.15 + n * 0.15;
    return [c * m + 0.2 * (1 - m), c * 0.96 * m + 0.19 * (1 - m), c * 0.88 * m + 0.17 * (1 - m), m * 0.7 + n * 0.3, 0.85];
  }, { normalStrength: 2.5 });

  gen('rooftile', 512, (u, v) => {
    const rows = 14, ry = v * rows, row = Math.floor(ry), fy = ry - row;
    const cols = 10, rx = u * cols + (row % 2) * 0.5, col = Math.floor(rx), fx = rx - col;
    const curve = Math.sqrt(Math.max(0, 1 - Math.pow((fx - 0.5) * 2, 2)));
    const edge = clamp((1 - fy) * 6);
    const n = tfbm(u * 30, v * 30, 30, 3);
    const t = hashId(((col % cols) + cols) % cols + row * 31);
    const r = 0.48 + t * 0.12 + n * 0.08;
    const shade = 0.55 + fy * 0.45;
    return [r * shade, r * 0.45 * shade, r * 0.32 * shade, curve * 0.4 + fy * 0.5 * edge, 0.75];
  }, { normalStrength: 2.5 });

  gen('slate', 512, (u, v) => {
    const rows = 16, ry = v * rows, row = Math.floor(ry), fy = ry - row;
    const cols = 12, rx = u * cols + (row % 2) * 0.5, col = Math.floor(rx), fx = rx - col;
    const seam = clamp(Math.min(fx, 1 - fx) * 30);
    const n = tfbm(u * 30, v * 30, 30, 3);
    const t = hashId(((col % cols) + cols) % cols + row * 7);
    const c = (0.22 + t * 0.08 + n * 0.05) * (0.7 + fy * 0.3);
    return [c * 0.95, c, c * 1.12, fy * 0.6 * seam, 0.55];
  }, { normalStrength: 2 });

  gen('thatch', 512, (u, v) => {
    const n = tfbm(u * 60, v * 4, 60, 3), m = tfbm(u * 8, v * 8, 8, 3);
    const rows = 8, fy = (v * rows) % 1;
    const c = 0.5 + n * 0.3 - (1 - fy) * 0.15;
    return [c * 0.82, c * 0.66, c * 0.34 - m * 0.05, n * 0.7 + fy * 0.4, 0.95];
  }, { normalStrength: 2.5 });

  gen('grass', 512, (u, v) => {
    const n = tfbm(u * 40, v * 40, 40, 4), m = tfbm(u * 6, v * 6, 6, 4), k = tfbm(u * 120, v * 120, 120, 2);
    const g = 0.35 + n * 0.25 + k * 0.15;
    return [g * 0.42 + m * 0.08, g * 0.78 + m * 0.05, g * 0.26, k * 0.6 + n * 0.4, 0.95];
  }, { normalStrength: 1.5 });

  gen('dirt', 512, (u, v) => {
    const n = tfbm(u * 20, v * 20, 20, 5), k = tfbm(u * 90, v * 90, 90, 2);
    const c = 0.3 + n * 0.2 + k * 0.08;
    return [c * 1.1, c * 0.82, c * 0.55, n * 0.7 + k * 0.3, 0.95];
  }, { normalStrength: 2 });

  gen('water', 512, (u, v) => {
    const h = tfbm(u * 8, v * 8, 8, 5);
    return [0.2, 0.35, 0.4, h, 0.05];
  }, { normalStrength: 4 });

  // Revision 1: garden set
  gen('leaves', 512, (u, v) => {
    const vo = voronoi(u, v, 26, 21), vo2 = voronoi(u + 0.37, v + 0.11, 40, 33);
    const leaf = Math.pow(clamp(1 - vo.d1 * 2.2), 0.6), leaf2 = Math.pow(clamp(1 - vo2.d1 * 2.4), 0.6);
    const n = tfbm(u * 12, v * 12, 12, 3);
    const t = hashId(vo.id), h = Math.max(leaf, leaf2 * 0.85);
    const g = 0.28 + t * 0.14 + n * 0.1 + h * 0.12;
    return [g * 0.55, g, g * 0.42, h * 0.9 + n * 0.1, 0.8 - h * 0.25];
  }, { normalStrength: 3 });
  gen('gravel', 512, (u, v) => {
    const vo = voronoi(u, v, 48, 17);
    const e = clamp(vo.edge * 9);
    const t = hashId(vo.id);
    const c = 0.55 + t * 0.25;
    return [c * (0.95 + t * 0.08), c * 0.92, c * 0.84, Math.sqrt(e) * 0.8, 0.9];
  }, { normalStrength: 2.5 });
  // Revision 1: textile set
  gen('linen', 256, (u, v) => {
    const wx = Math.sin(u * 128 * Math.PI * 2) * 0.5 + 0.5, wy = Math.sin(v * 128 * Math.PI * 2) * 0.5 + 0.5;
    const slub = tfbm(u * 40, v * 3, 40, 2), n = tfbm(u * 16, v * 16, 16, 3);
    const c = 0.86 + n * 0.08 - slub * 0.05;
    return [c, c * 0.98, c * 0.93, (wx * 0.5 + wy * 0.5) * 0.35 + slub * 0.3, 0.92];
  }, { normalStrength: 1.0 });
  gen('wool', 256, (u, v) => {
    const k = 48, x = (u * k) % 1, y = (v * k * 1.4) % 1;
    const vstitch = Math.abs(Math.abs(x - 0.5) * 2 - y);
    const st = 1 - Math.min(1, vstitch * 2.2);
    const n = tfbm(u * 24, v * 24, 24, 4), fuzz = tfbm(u * 160, v * 160, 160, 2);
    const c = 0.8 + n * 0.12 + fuzz * 0.08;
    return [c, c, c, st * 0.6 + fuzz * 0.3, 0.98];
  }, { normalStrength: 1.6 });
  gen('cloth', 512, (u, v) => {
    // draped folds running mostly vertically + fine weave
    const f = Math.sin((u * 7 + tfbm(u * 3, v * 2, 3, 3) * 1.6) * Math.PI * 2) * 0.5 + 0.5;
    const f2 = Math.sin((u * 17 + v * 2 + tfbm(u * 6, v * 4, 6, 2)) * Math.PI * 2) * 0.5 + 0.5;
    const weave = (Math.sin(u * 256 * Math.PI) * Math.sin(v * 256 * Math.PI)) * 0.5 + 0.5;
    const n = tfbm(u * 20, v * 20, 20, 3);
    const c = 0.82 + n * 0.08 + (f - 0.5) * 0.1;
    return [c, c, c, f * 0.7 + f2 * 0.25 + weave * 0.1, 0.94];
  }, { normalStrength: 2.2 });
  gen('fabric', 256, (u, v) => {
    const w = (Math.sin(u * 256 * Math.PI) * Math.sin(v * 256 * Math.PI)) * 0.5 + 0.5;
    const n = tfbm(u * 16, v * 16, 16, 3);
    const c = 0.85 + n * 0.1;
    return [c, c, c, w * 0.5 + n * 0.3, 0.95];
  }, { normalStrength: 0.8 });

  // Tapestry: rich red/gold diamond pattern.
  gen('tapestry', 512, (u, v) => {
    const k = 6, x = (u * k) % 1, y = (v * k) % 1;
    const d = Math.abs(x - 0.5) + Math.abs(y - 0.5);
    const gold = d > 0.38 && d < 0.45 ? 1 : 0;
    const inner = d < 0.2 ? 1 : 0;
    const n = tfbm(u * 64, v * 64, 64, 2);
    let c = [0.42, 0.06, 0.07];
    if (inner) c = [0.12, 0.16, 0.36];
    if (gold) c = [0.85, 0.62, 0.22];
    return [c[0] * (0.85 + n * 0.3), c[1] * (0.85 + n * 0.3), c[2] * (0.85 + n * 0.3), gold * 0.5 + n * 0.3, 0.9];
  }, { normalStrength: 1.5 });

  gen('wallpaper', 512, (u, v) => {
    const stripe = Math.sin(u * 20 * Math.PI * 2) > 0.6 ? 1 : 0;
    const flor = Math.pow(Math.max(0, Math.sin(u * 10 * Math.PI * 2) * Math.sin(v * 10 * Math.PI * 2)), 4);
    const n = tfbm(u * 32, v * 32, 32, 2);
    const c = [0.26 + stripe * 0.05 + flor * 0.1, 0.36 + stripe * 0.05 + flor * 0.08, 0.3 + flor * 0.03];
    return [c[0] * (0.9 + n * 0.2), c[1] * (0.9 + n * 0.2), c[2] * (0.9 + n * 0.2), n * 0.2, 0.9];
  }, { normalStrength: 0.6 });

  gen('soil', 512, (u, v) => {
    const n = tfbm(u * 12, v * 12, 12, 5), k = tfbm(u * 60, v * 60, 60, 2);
    const pebble = voronoi(u, v, 18, 9);
    const p = pebble.d1 < 0.18 ? 1 : 0;
    const c = 0.26 + n * 0.16;
    const r = c * 1.15 * (1 - p) + (0.45 + hashId(pebble.id) * 0.2) * p;
    return [r, (c * 0.8) * (1 - p) + 0.42 * p, (c * 0.55) * (1 - p) + 0.38 * p, n * 0.5 + k * 0.2 + p * 0.5, 0.95];
  }, { normalStrength: 2.5 });

  gen('leather', 256, (u, v) => {
    const vo = voronoi(u, v, 24, 5);
    const n = tfbm(u * 16, v * 16, 16, 4);
    const c = 0.32 + n * 0.1;
    return [c * 1.2, c * 0.68, c * 0.38, clamp(vo.edge * 6) * 0.5 + n * 0.3, 0.45 + n * 0.2];
  }, { normalStrength: 1.5 });

  gen('marble', 512, (u, v) => {
    const n = tfbm(u * 6, v * 6, 6, 6);
    const vein = Math.pow(Math.abs(Math.sin((u * 3 + n * 4) * Math.PI)), 0.25);
    const tile = (Math.floor(u * 4) + Math.floor(v * 4)) % 2;
    const c = tile ? 0.88 * vein : 0.2 + 0.1 * vein;
    const g = clamp(Math.min((u * 4) % 1, (v * 4) % 1) * 80);
    return [c * g, c * 0.97 * g, c * 0.92 * g, g * 0.3, 0.2];
  }, { normalStrength: 1 });
}

export function tex(name, rx = 1, ry = 1) {
  const src = cache[name];
  if (!src) throw new Error('missing texture ' + name);
  const out = {};
  for (const k of ['map', 'normalMap', 'roughnessMap']) {
    const t = src[k].clone();
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    out[k] = t;
  }
  return out;
}

// Soft round sprite for particles, fog puffs, glows.
let soft;
export function softSprite() {
  if (soft) return soft;
  const c = makeCanvas(128), g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  soft = new THREE.CanvasTexture(c);
  return soft;
}
let puff;
export function puffSprite() {
  if (puff) return puff;
  const n = 256, c = makeCanvas(n), g = c.getContext('2d'), im = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x / n - 0.5, dy = y / n - 0.5, r = Math.hypot(dx, dy) * 2;
    const f = tfbm(x / n * 6, y / n * 6, 6, 5);
    const a = clamp((1 - r) * 1.6 - 0.2) * (0.4 + f * 0.9);
    const i = (y * n + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = clamp(a) * 255;
  }
  g.putImageData(im, 0, 0);
  puff = new THREE.CanvasTexture(c);
  return puff;
}
