// Pure helpers. Every animation in the film is a function of the clock `t`.
import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const ss = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
export const sss = (a, b, x) => { const t = inv(a, b, x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
};
// Pulse 0..1..0 between a and b with soft edges.
export const pulse = (a, b, x, edge = 0.3) => ss(a, a + edge, x) * (1 - ss(b - edge, b, x));

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 1D value noise, deterministic.
function hash1(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
export function noise1(x) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash1(i), hash1(i + 1), u) * 2 - 1;
}
export function fbm1(x, o = 3) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise1(x * f + i * 17.3); f *= 2; a *= 0.5; } return s; }

// 2D value noise for textures.
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
export function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}
export function fbm2(x, y, o = 4) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * noise2(x * f, y * f); n += a; f *= 2.03; a *= 0.5; } return s / n; }
// Tileable fbm (period p, in noise units).
export function tfbm(x, y, p, o = 4) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < o; i++) {
    const P = p * f, X = x * f, Y = y * f;
    const ix = Math.floor(X), iy = Math.floor(Y), fx = X - ix, fy = Y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const m = (v) => ((v % P) + P) % P;
    const h = (xx, yy) => hash2(m(xx) + i * 31, m(yy) + i * 57);
    const v = lerp(lerp(h(ix, iy), h(ix + 1, iy), ux), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), ux), uy);
    s += a * v; n += a; f *= 2; a *= 0.5;
  }
  return s / n;
}

// Camera path: positions and look targets as Catmull-Rom curves over local time 0..1.
export function camPath(pos, look, { tension = 0.5 } = {}) {
  const pc = new THREE.CatmullRomCurve3(pos.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension);
  const lc = new THREE.CatmullRomCurve3(look.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension);
  return (u) => ({ pos: pc.getPoint(clamp(u)), look: lc.getPoint(clamp(u)) });
}

// Gentle handheld drift, deterministic.
export function shake(t, amp = 0.02, speed = 0.6) {
  return new THREE.Vector3(fbm1(t * speed) * amp, fbm1(t * speed + 40) * amp, fbm1(t * speed + 80) * amp);
}

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const deg = (d) => (d * Math.PI) / 180;
