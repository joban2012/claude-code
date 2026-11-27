// Buildings and props, all procedural.
import * as THREE from 'three';
import { M, G, mesh, grp, lathe, bake, glowMat } from './mat.js';
import { rng } from './util.js';

// Shared window-glow materials; scenes change their intensity.
export const WIN = {
  warm: new THREE.MeshStandardMaterial({ color: 0x1a120a, emissive: 0xffa040, emissiveIntensity: 0, roughness: 0.3 }),
  cool: new THREE.MeshStandardMaterial({ color: 0x2a3440, emissive: 0xffb860, emissiveIntensity: 0, roughness: 0.2, metalness: 0.2 }),
};

function gableGeom(w, d, h) {
  // Triangular prism roof along x: width w (x), depth d (z), height h. With overhang included by caller.
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, h); s.lineTo(d / 2, 0); s.lineTo(-d / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
  // UVs: project for slopes
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5, (p.getY(i) + Math.abs(p.getZ(i))) * 0.5);
  return g;
}
function roofSlabs(w, d, h, mat, th = 0.12) {
  // Two thick slabs forming a pitched roof (looks better than a prism).
  const g = new THREE.Group();
  const half = d / 2, len = Math.hypot(half, h), ang = Math.atan2(h, half);
  for (const s of [-1, 1]) {
    const m = mesh(new THREE.BoxGeometry(w, th, len + 0.25), mat, 0, h / 2, s * half / 2, { rx: s * ang });
    // remap UVs to scale texture by size
    const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2, uv.getY(i) * len / 2);
    g.add(m);
  }
  return g;
}

// Tudor timber-framed house. Returns baked group. o: {w,d,floors,seed,roof:'tile'|'thatch',night}
export function tudorHouse(o = {}) {
  const r = rng(o.seed ?? 1);
  const w = o.w ?? 4 + r() * 2, d = o.d ?? 4, fl = o.floors ?? (r() > 0.4 ? 2 : 1), fh = 2.4;
  const plasterC = [0xefe3c8, 0xe8d6b0, 0xf2ead8, 0xe0cfa8, 0xd8c8b8][Math.floor(r() * 5)];
  const plaster = M(plasterC, { rough: 0.95, tex: ['plaster', w / 3, fh / 3] });
  const timber = M(0x3a2618, { rough: 0.8, tex: ['planks', 0.3, 1] });
  const stone = M(0x8a8478, { tex: ['stone', 1, 1] });
  const g = new THREE.Group();
  g.add(mesh(G('box', w + 0.1, 0.4, d + 0.1), stone, 0, 0.2, 0));
  let y = 0.4, cw = w, cd = d;
  for (let f = 0; f < fl; f++) {
    const jet = f > 0 ? 0.35 : 0;
    cw = w + jet * 2 * (f > 0 ? 0.5 : 0); cd = d + jet;
    g.add(mesh(new THREE.BoxGeometry(cw, fh, cd), plaster, 0, y + fh / 2, jet / 2));
    // timber frame on front & back & sides
    for (const zs of [1, -1]) {
      const z = jet / 2 + zs * (cd / 2 + 0.03);
      g.add(mesh(G('box', cw + 0.06, 0.16, 0.08), timber, 0, y + 0.08, z));
      g.add(mesh(G('box', cw + 0.06, 0.16, 0.08), timber, 0, y + fh - 0.08, z));
      const n = Math.max(3, Math.round(cw / 0.9));
      for (let i = 0; i <= n; i++) g.add(mesh(G('box', 0.14, fh, 0.08), timber, -cw / 2 + (i * cw) / n, y + fh / 2, z));
      // diagonal braces
      for (let i = 0; i < n; i += 2) {
        const x0 = -cw / 2 + (i * cw) / n, x1 = -cw / 2 + ((i + 1) * cw) / n;
        const len = Math.hypot(x1 - x0, fh - 0.3);
        g.add(mesh(G('box', 0.1, len, 0.07), timber, (x0 + x1) / 2, y + fh / 2, z, { rz: (i / 2) % 2 ? Math.atan2(x1 - x0, fh - 0.3) : -Math.atan2(x1 - x0, fh - 0.3) }));
      }
      // windows
      const wn = Math.max(1, Math.floor(cw / 2));
      for (let i = 0; i < wn; i++) {
        const wx = -cw / 2 + ((i + 0.5) * cw) / wn + (f === 0 && i === 0 && zs === 1 ? 0.6 : 0);
        if (f === 0 && zs === 1 && i === wn - 1 && wn > 1) continue;
        g.add(mesh(G('box', 0.85, 0.8, 0.06), WIN[o.win ?? 'warm'], wx, y + fh * 0.55, z + zs * 0.02, { cast: false }));
        g.add(mesh(G('box', 1.0, 0.1, 0.12), timber, wx, y + fh * 0.55 - 0.45, z + zs * 0.03));
        g.add(mesh(G('box', 0.05, 0.8, 0.09), timber, wx, y + fh * 0.55, z + zs * 0.03));
        g.add(mesh(G('box', 0.85, 0.05, 0.09), timber, wx, y + fh * 0.55, z + zs * 0.03));
      }
    }
    for (const xs of [1, -1]) {
      const x = xs * (cw / 2 + 0.03);
      for (const zz of [-1, 0, 1]) g.add(mesh(G('box', 0.08, fh, 0.16), timber, x, y + fh / 2, jet / 2 + zz * (cd / 2 - 0.05)));
      g.add(mesh(G('box', 0.08, 0.16, cd + 0.06), timber, x, y + fh - 0.08, jet / 2));
      g.add(mesh(G('box', 0.08, 0.16, cd + 0.06), timber, x, y + 0.08, jet / 2));
      const len = Math.hypot(cd / 2 - 0.1, fh - 0.3);
      g.add(mesh(G('box', 0.07, len, 0.1), timber, x, y + fh / 2, jet / 2 - cd / 4, { rx: Math.atan2(cd / 2 - 0.1, fh - 0.3) }));
      g.add(mesh(G('box', 0.07, len, 0.1), timber, x, y + fh / 2, jet / 2 + cd / 4, { rx: -Math.atan2(cd / 2 - 0.1, fh - 0.3) }));
    }
    y += fh;
  }
  // door
  g.add(mesh(G('box', 0.95, 1.8, 0.1), M(0x5a3a22, { tex: ['planks', 0.6, 1] }), w / 2 - 0.9, 1.3, d / 2 + 0.04));
  g.add(mesh(G('sphere', 0.04, 8, 6), M(0x222222, { metal: 1, rough: 0.4 }), w / 2 - 0.6, 1.3, d / 2 + 0.11, { cast: false }));
  // roof
  const rh = 1.8 + r() * 0.8;
  const roofMat = o.roof === 'thatch' ? M(0xc8a060, { tex: ['thatch', 1, 1], rough: 1 }) : M(0xb06040, { tex: ['rooftile', 1, 1], rough: 0.8 });
  const roof = roofSlabs(cw + 0.6, cd + 0.6, rh, roofMat, o.roof === 'thatch' ? 0.35 : 0.14);
  roof.position.set(0, y, (fl > 1 ? 0.35 : 0) / 2); g.add(roof);
  // gable ends
  const gab = mesh(gableGeom(cw - 0.05, cd - 0.05, rh - 0.1), plaster, 0, y, (fl > 1 ? 0.35 : 0) / 2); g.add(gab);
  // chimney
  const cx = (r() - 0.5) * cw * 0.6;
  g.add(mesh(G('box', 0.6, rh + 1.4, 0.6), M(0x8a4a38, { tex: ['brick', 0.5, 1.5] }), cx, y + (rh + 1.4) / 2 - 0.4, -cd * 0.15));
  g.add(mesh(G('box', 0.75, 0.15, 0.75), stone, cx, y + rh + 1.0, -cd * 0.15));
  const out = bake(g);
  out.userData.chimney = new THREE.Vector3(cx, y + rh + 1.1, -cd * 0.15);
  out.userData.size = { w, d, h: y + rh };
  return out;
}

// Victorian brick terrace house segment. o: {w, floors, seed, color}
export function victorianHouse(o = {}) {
  const r = rng(o.seed ?? 7);
  const w = o.w ?? 5, d = 6, fl = o.floors ?? 3, fh = 2.8;
  const brickTint = [0x9a5a48, 0x8a4e40, 0xa86a50, 0x7a4a3c, 0x6a5a50][Math.floor(r() * 5)];
  const brick = M(brickTint, { tex: ['brick', w / 2.5, (fl * fh) / 2.5], rough: 0.9 });
  const trim = M(0xe8e2d4, { rough: 0.6 });
  const g = new THREE.Group();
  const H = fl * fh;
  g.add(mesh(new THREE.BoxGeometry(w, H, d), brick, 0, H / 2, 0));
  g.add(mesh(G('box', w + 0.1, 0.4, d + 0.1), M(0x5a5650, { tex: ['stone', 2, 0.3] }), 0, 0.2, 0));
  for (let f = 0; f < fl; f++) {
    const y = f * fh;
    g.add(mesh(G('box', w + 0.06, 0.12, 0.1), trim, 0, y + fh - 0.06, d / 2 + 0.02));
    const wn = Math.max(1, Math.round(w / 2.2));
    for (let i = 0; i < wn; i++) {
      const wx = -w / 2 + ((i + 0.5) * w) / wn;
      if (f === 0 && i === 0) continue; // door slot
      const wy = y + fh * 0.52;
      g.add(mesh(G('box', 1.0, 1.55, 0.05), WIN[o.win ?? 'cool'], wx, wy, d / 2 + 0.01, { cast: false }));
      g.add(mesh(G('box', 1.18, 0.12, 0.2), trim, wx, wy - 0.84, d / 2 + 0.06));
      g.add(mesh(G('box', 1.18, 0.14, 0.12), trim, wx, wy + 0.84, d / 2 + 0.04));
      g.add(mesh(G('box', 0.06, 1.55, 0.08), trim, wx, wy, d / 2 + 0.04));
      g.add(mesh(G('box', 1.0, 0.05, 0.08), trim, wx, wy, d / 2 + 0.04));
      g.add(mesh(G('box', 0.08, 1.6, 0.1), trim, wx - 0.52, wy, d / 2 + 0.04));
      g.add(mesh(G('box', 0.08, 1.6, 0.1), trim, wx + 0.52, wy, d / 2 + 0.04));
    }
  }
  // door with steps
  const dx = -w / 2 + w / (2 * Math.max(1, Math.round(w / 2.2)));
  const doorC = [0x1e3a2a, 0x3a1e1e, 0x1e2a3a, 0x222222][Math.floor(r() * 4)];
  g.add(mesh(G('box', 1.0, 2.1, 0.1), M(doorC, { rough: 0.35, clearcoat: 1 }), dx, 1.45, d / 2 + 0.03));
  g.add(mesh(G('box', 1.3, 0.15, 0.2), trim, dx, 2.6, d / 2 + 0.08));
  g.add(mesh(G('box', 1.0, 0.35, 0.5), M(0x9a9690, { tex: ['stone', 0.5, 0.2] }), dx, 0.4, d / 2 + 0.25));
  g.add(mesh(G('sphere', 0.05, 10, 8), M(0xd8b060, { metal: 1, rough: 0.25 }), dx + 0.3, 1.4, d / 2 + 0.1, { cast: false }));
  g.add(mesh(G('box', 0.7, 0.3, 0.05), WIN[o.win ?? 'cool'], dx, 2.35, d / 2 + 0.04, { cast: false }));
  // cornice + roof
  g.add(mesh(G('box', w + 0.3, 0.3, d + 0.3), trim, 0, H + 0.15, 0));
  const roof = roofSlabs(w + 0.2, d + 0.4, 2.2, M(0x3a3a44, { tex: ['slate', 1, 1], rough: 0.6 }), 0.12);
  roof.position.y = H + 0.3; g.add(roof);
  // chimney stack with pots
  const cx = (r() > 0.5 ? 1 : -1) * w * 0.35;
  g.add(mesh(G('box', 1.0, 3.2, 0.7), brick, cx, H + 1.6, 0));
  for (let i = 0; i < 3; i++) g.add(mesh(G('cyl', 0.1, 0.13, 0.45, 10), M(0xb0603a, { rough: 0.8 }), cx - 0.3 + i * 0.3, H + 3.4, 0));
  const out = bake(g);
  out.userData.chimney = new THREE.Vector3(cx, H + 3.7, 0);
  out.userData.size = { w, d, h: H };
  return out;
}

export function church(o = {}) {
  const stone = M(0xb0a898, { tex: ['stone', 3, 3] });
  const g = new THREE.Group();
  g.add(mesh(G('box', 7, 7, 16), stone, 0, 3.5, 0));
  const roof = roofSlabs(16.6, 7.6, 4, M(0x5a5a62, { tex: ['slate', 3, 2] }), 0.2); roof.rotation.y = Math.PI / 2; roof.position.y = 7; g.add(roof);
  g.add(mesh(G('box', 5, 16, 5), stone, 0, 8, 9));
  g.add(mesh(G('cone', 3.6, 12, 4), M(0x4a4a52, { tex: ['slate', 2, 4] }), 0, 22, 9, { ry: Math.PI / 4 }));
  g.add(mesh(G('cyl', 0.06, 0.06, 1.5, 6), M(0xd8b060, { metal: 1, rough: 0.3 }), 0, 28.6, 9));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(mesh(G('box', 0.1, 2.4, 1.0), WIN.warm, s * 3.52, 4, -5 + i * 3.4, { cast: false }));
  g.add(mesh(G('circle', 1.4, 24), WIN.warm, 0, 12, 11.52, { cast: false }));
  return bake(g);
}

export function castle(o = {}) {
  const stone = M(0x9a9488, { tex: ['stone', 4, 4] });
  const g = new THREE.Group();
  const tower = (x, z, r, h) => {
    g.add(mesh(G('cyl', r, r * 1.08, h, 20), stone, x, h / 2, z));
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.add(mesh(G('box', 0.7, 0.8, 0.5), stone, x + Math.cos(a) * r, h + 0.4, z + Math.sin(a) * r, { ry: -a })); }
    g.add(mesh(G('cone', r * 1.15, r * 2.2, 20), M(0x3a4258, { tex: ['slate', 3, 2] }), x, h + 0.8 + r * 1.1, z));
    g.add(mesh(G('box', 0.1, 0.9, 0.04), WIN.warm, x, h * 0.7, z + r + 0.02, { cast: false }));
  };
  g.add(mesh(G('box', 18, 9, 14), stone, 0, 4.5, 0));
  for (let i = 0; i < 14; i++) { g.add(mesh(G('box', 0.8, 0.9, 0.6), stone, -8.6 + i * 1.32, 9.45, 7)); g.add(mesh(G('box', 0.8, 0.9, 0.6), stone, -8.6 + i * 1.32, 9.45, -7)); }
  tower(-9, 7, 2.2, 13); tower(9, 7, 2.2, 13); tower(-9, -7, 2.2, 13); tower(9, -7, 2.2, 13); tower(0, -2, 3.2, 20);
  g.add(mesh(G('box', 3.4, 4.5, 0.5), M(0x3a2414, { tex: ['planks', 1, 1] }), 0, 2.3, 7.1));
  const out = bake(g);
  return out;
}

// Pennant flag that waves; returns group with userData.update(t)
export function flag(color = 0xc0182a, pole = 4) {
  const g = new THREE.Group();
  g.add(mesh(G('cyl', 0.05, 0.06, pole, 8), M(0x5a4030, { rough: 0.6 }), 0, pole / 2, 0));
  const geo = new THREE.PlaneGeometry(1.8, 1.1, 16, 6);
  const base = geo.attributes.position.array.slice();
  const f = mesh(geo, M(color, { rough: 0.8, side: THREE.DoubleSide, noCache: true }), 0.9, pole - 0.6, 0);
  g.add(f);
  g.userData.update = (t) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = base[i * 3] + 0.9; p.setZ(i, Math.sin(x * 3 - t * 6) * 0.12 * x); }
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  return g;
}

// ---------- Nature ----------
const leafMats = [0x4f7a32, 0x5d8a3a, 0x3f6a2c, 0x6a9440].map((c) => M(c, { rough: 0.9 }));
export function tree(seed = 1, s = 1, kind = 'round') {
  const r = rng(seed);
  const g = new THREE.Group();
  const bark = M(0x5a4030, { rough: 0.95 });
  const h = 2 + r() * 1.5;
  g.add(mesh(G('cyl', 0.12, 0.25, h, 8), bark, 0, h / 2, 0));
  if (kind === 'pine') {
    for (let i = 0; i < 4; i++) g.add(mesh(G('cone', 1.4 - i * 0.28, 1.6, 9), M(0x2f5a34, { rough: 0.9 }), 0, h + i * 0.8 - 0.4, 0));
  } else {
    const lm = leafMats[Math.floor(r() * 4)];
    for (let i = 0; i < 6; i++) g.add(mesh(G('ico', 0.9 + r() * 0.5, 2), lm, (r() - 0.5) * 1.4, h + 0.4 + r() * 1.2, (r() - 0.5) * 1.4, { s: [1, 0.85, 1] }));
  }
  g.scale.setScalar(s);
  return bake(g);
}
export function rock(seed = 1, s = 1) {
  const r = rng(seed);
  const geo = new THREE.DodecahedronGeometry(1, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.8 + r() * 0.35; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const m = mesh(geo, M(0x7a766c, { tex: ['stone', 0.5, 0.5], rough: 0.9 }), 0, 0, 0, { s });
  return m;
}
export function reeds(seed = 1, n = 20, spread = 1) {
  const r = rng(seed); const g = new THREE.Group();
  const m = M(0x6a8a3a, { rough: 0.9 }), cat = M(0x5a3a20, { rough: 0.9 });
  for (let i = 0; i < n; i++) {
    const h = 0.8 + r() * 0.9, x = (r() - 0.5) * spread, z = (r() - 0.5) * spread;
    g.add(mesh(G('cyl', 0.012, 0.02, h, 4), m, x, h / 2, z, { rz: (r() - 0.5) * 0.25, rx: (r() - 0.5) * 0.25, cast: false }));
    if (r() > 0.6) g.add(mesh(G('cap', 0.03, 0.14, 4, 6), cat, x, h, z, { cast: false }));
  }
  return bake(g, { cast: false });
}
export function flowers(seed, n, spread, colors = [0xf0e040, 0xf05080, 0xffffff, 0xa060f0]) {
  const r = rng(seed); const g = new THREE.Group();
  const stem = M(0x4a7a2a);
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * spread, z = (r() - 0.5) * spread;
    g.add(mesh(G('cyl', 0.01, 0.01, 0.3, 3), stem, x, 0.15, z, { cast: false }));
    g.add(mesh(G('sphere', 0.05, 6, 4), M(colors[Math.floor(r() * colors.length)], { rough: 0.7 }), x, 0.32, z, { s: [1, 0.5, 1], cast: false }));
  }
  return bake(g, { cast: false });
}
export function fence(len = 6) {
  const g = new THREE.Group(); const w = M(0x7a5a3a, { tex: ['planks', 0.2, 1] });
  for (let i = 0; i <= len; i++) g.add(mesh(G('box', 0.12, 1.1, 0.12), w, i, 0.55, 0));
  g.add(mesh(G('box', len, 0.1, 0.06), w, len / 2, 0.85, 0)); g.add(mesh(G('box', len, 0.1, 0.06), w, len / 2, 0.45, 0));
  return bake(g);
}
export function windmill() {
  const g = new THREE.Group();
  g.add(mesh(lathe([[2.2, 0], [1.6, 7], [0.001, 7.01]], 16), M(0xe8dcc0, { tex: ['plaster', 3, 3] }), 0, 0, 0));
  g.add(mesh(G('cone', 1.9, 2.2, 16), M(0x8a4a30, { tex: ['thatch', 2, 1] }), 0, 8, 0));
  const blades = new THREE.Group(); blades.position.set(0, 7.2, 1.9); g.add(blades);
  const wood = M(0x6a4a30);
  for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.z = (i * Math.PI) / 2; b.add(mesh(G('box', 0.15, 5, 0.1), wood, 0, 2.6, 0)); b.add(mesh(G('box', 0.9, 4, 0.03), M(0xf0e8d8, { rough: 1 }), 0.5, 2.9, 0)); blades.add(b); }
  g.userData.blades = blades;
  return g;
}

// ---------- Props ----------
export function barrel(s = 1) {
  const g = new THREE.Group();
  g.add(mesh(lathe([[0.001, 0], [0.32, 0], [0.38, 0.25], [0.4, 0.45], [0.38, 0.65], [0.32, 0.9], [0.001, 0.9]], 20), M(0x7a5232, { tex: ['planks', 2, 1] }), 0, 0, 0));
  for (const y of [0.12, 0.78]) g.add(mesh(G('torus', 0.355, 0.02, 6, 24), M(0x333333, { metal: 0.8, rough: 0.5 }), 0, y, 0, { rx: Math.PI / 2 }));
  for (const y of [0.32, 0.58]) g.add(mesh(G('torus', 0.395, 0.02, 6, 24), M(0x333333, { metal: 0.8, rough: 0.5 }), 0, y, 0, { rx: Math.PI / 2 }));
  g.scale.setScalar(s);
  return g;
}
export function bucket(fill = null) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 16, 1, true), M(0x7a5a3a, { tex: ['planks', 1, 0.5], side: THREE.DoubleSide }), 0, 0.15, 0));
  g.add(mesh(G('cyl', 0.13, 0.13, 0.02, 16), M(0x6a4a2a), 0, 0.01, 0));
  g.add(mesh(G('torus', 0.17, 0.012, 6, 20), M(0x333333, { metal: 0.8 }), 0, 0.27, 0, { rx: Math.PI / 2 }));
  g.add(mesh(G('torus', 0.17, 0.008, 6, 20, Math.PI), M(0x444444, { metal: 0.8 }), 0, 0.3, 0));
  if (fill) { const f = mesh(G('cyl', 0.16, 0.16, 0.02, 16), M(fill, { rough: 0.6 }), 0, 0.22, 0); g.add(f); g.userData.fill = f; }
  return g;
}
export function shovel() {
  const g = new THREE.Group();
  g.add(mesh(G('cyl', 0.02, 0.02, 1.3, 6), M(0x7a5a3a), 0, 0.65, 0));
  g.add(mesh(G('box', 0.22, 0.28, 0.02), M(0x6a6a6a, { metal: 0.7, rough: 0.5 }), 0, -0.1, 0.0));
  g.add(mesh(G('box', 0.16, 0.03, 0.03), M(0x7a5a3a), 0, 1.3, 0));
  return g;
}
export function lantern(intensity = 3) {
  const g = new THREE.Group();
  const iron = M(0x2a2622, { metal: 0.6, rough: 0.5 });
  g.add(mesh(G('cyl', 0.07, 0.09, 0.03, 6), iron, 0, 0, 0));
  g.add(mesh(G('cone', 0.09, 0.1, 6), iron, 0, 0.23, 0));
  g.add(mesh(G('torus', 0.04, 0.008, 4, 10), iron, 0, 0.3, 0));
  const glass = glowMat(0xffb050, intensity);
  g.add(mesh(G('cyl', 0.065, 0.065, 0.17, 6), glass, 0, 0.1, 0, { cast: false }));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(mesh(G('box', 0.01, 0.18, 0.01), iron, Math.cos(a) * 0.07, 0.1, Math.sin(a) * 0.07, { cast: false })); }
  g.userData.glass = glass;
  return g;
}
export function cart() {
  const g = new THREE.Group();
  const w = M(0x6a4a2a, { tex: ['planks', 1, 1] });
  g.add(mesh(G('box', 1.4, 0.08, 2.0), w, 0, 0.6, 0));
  for (const s of [-1, 1]) { g.add(mesh(G('box', 0.06, 0.4, 2.0), w, s * 0.7, 0.8, 0)); }
  g.add(mesh(G('box', 1.4, 0.4, 0.06), w, 0, 0.8, -1.0));
  for (const s of [-1, 1]) {
    const wh = new THREE.Group(); wh.position.set(s * 0.8, 0.5, 0.1); g.add(wh);
    wh.add(mesh(G('torus', 0.45, 0.05, 8, 24), M(0x4a3420), 0, 0, 0, { ry: Math.PI / 2 }));
    for (let i = 0; i < 6; i++) wh.add(mesh(G('box', 0.04, 0.88, 0.04), M(0x5a3e24), 0, 0, 0, { rx: (i * Math.PI) / 6 }));
    wh.add(mesh(G('cyl', 0.08, 0.08, 0.12, 10), M(0x3a2814), 0, 0, 0, { rz: Math.PI / 2 }));
    g.add(mesh(G('cyl', 0.035, 0.035, 1.6, 6), w, s * 0.55, 0.75, 1.7, { rx: Math.PI / 2 - 0.25 }));
  }
  return g;
}
export function ladder(h = 3) {
  const g = new THREE.Group(); const w = M(0x8a6a4a);
  for (const s of [-1, 1]) g.add(mesh(G('box', 0.06, h, 0.06), w, s * 0.22, h / 2, 0));
  for (let y = 0.3; y < h; y += 0.35) g.add(mesh(G('cyl', 0.02, 0.02, 0.44, 6), w, 0, y, 0, { rz: Math.PI / 2 }));
  return g;
}
export function table(w = 2, d = 1, h = 0.8, mat) {
  const g = new THREE.Group(); const m = mat ?? M(0x6a4a2e, { tex: ['planks', w / 2, d / 2] });
  g.add(mesh(G('box', w, 0.08, d), m, 0, h, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(mesh(G('box', 0.08, h, 0.08), m, x * (w / 2 - 0.1), h / 2, z * (d / 2 - 0.1)));
  return g;
}
export function stool(h = 0.45) {
  const g = new THREE.Group(); const m = M(0x6a4a2e);
  g.add(mesh(G('cyl', 0.2, 0.2, 0.05, 12), m, 0, h, 0));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; g.add(mesh(G('cyl', 0.025, 0.025, h, 6), m, Math.cos(a) * 0.13, h / 2, Math.sin(a) * 0.13, { rz: Math.cos(a) * 0.1, rx: -Math.sin(a) * 0.1 })); }
  return g;
}
export function bed() {
  const g = new THREE.Group();
  const wood = M(0x4a3020, { tex: ['planks', 1, 1] });
  g.add(mesh(G('box', 1.3, 0.35, 2.1), wood, 0, 0.3, 0));
  g.add(mesh(G('box', 1.4, 1.2, 0.1), wood, 0, 0.6, -1.05));
  g.add(mesh(G('box', 1.4, 0.7, 0.1), wood, 0, 0.35, 1.05));
  g.add(mesh(G('box', 1.2, 0.2, 2.0), M(0xf0ece0, { rough: 1 }), 0, 0.55, 0));
  g.add(mesh(G('cap', 0.12, 0.6, 6, 12), M(0xfaf8f2, { rough: 1, tex: ['fabric', 2, 2] }), 0, 0.72, -0.8, { rz: Math.PI / 2 }));
  const blanket = mesh(G('box', 1.26, 0.12, 1.45), M(0x7a2a2a, { rough: 0.95, tex: ['fabric', 4, 4] }), 0, 0.68, 0.3);
  g.add(blanket); g.userData.blanket = blanket;
  return g;
}
export function candle(flame = 3) {
  const g = new THREE.Group();
  g.add(mesh(G('cyl', 0.06, 0.07, 0.03, 12), M(0x8a7a5a, { metal: 0.6, rough: 0.4 }), 0, 0.015, 0));
  g.add(mesh(G('cyl', 0.025, 0.025, 0.18, 10), M(0xf4ecd8, { rough: 0.6 }), 0, 0.12, 0));
  const fm = glowMat(0xffb040, flame);
  const f = mesh(G('sphere', 0.022, 10, 8), fm, 0, 0.24, 0, { s: [0.7, 1.6, 0.7], cast: false });
  g.add(f); g.userData.flame = f; g.userData.fm = fm;
  return g;
}
export function jar(content = null, s = 1) {
  const g = new THREE.Group();
  g.add(mesh(lathe([[0.001, 0], [0.12, 0], [0.14, 0.05], [0.14, 0.25], [0.1, 0.3], [0.09, 0.34], [0.001, 0.34]], 18), M(0xbfe0e0, { transparent: true, opacity: 0.35, rough: 0.05, metal: 0.1 }), 0, 0, 0, { cast: false }));
  if (content) g.add(mesh(G('cyl', 0.125, 0.125, 0.2, 14), M(content, { rough: 0.3, transparent: true, opacity: 0.8 }), 0, 0.11, 0, { cast: false }));
  g.add(mesh(G('cyl', 0.095, 0.095, 0.04, 14), M(0x8a6a4a), 0, 0.35, 0));
  g.scale.setScalar(s);
  return g;
}
export function book(color, s = 1) { return mesh(G('box', 0.05, 0.28, 0.2), M(color, { rough: 0.7 }), 0, 0.14, 0, { s }); }
export function shelfWithJars(seed = 3, w = 2) {
  const r = rng(seed); const g = new THREE.Group(); const wood = M(0x5a3a22, { tex: ['planks', 1, 1] });
  for (let i = 0; i < 4; i++) g.add(mesh(G('box', w, 0.05, 0.4), wood, 0, 0.3 + i * 0.55, 0));
  for (const s of [-1, 1]) g.add(mesh(G('box', 0.05, 2.1, 0.4), wood, s * w / 2, 1.05, 0));
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) {
    if (r() > 0.75) continue;
    const kind = r();
    const x = -w / 2 + 0.2 + k * (w - 0.3) / 6;
    if (kind < 0.5) { const j = jar([0x6a8a3a, 0xa04a2a, 0xd8c060, 0x3a4a8a, 0x5a2a5a][Math.floor(r() * 5)], 0.6 + r() * 0.4); j.position.set(x, 0.33 + i * 0.55, 0); g.add(j); }
    else for (let b = 0; b < 3; b++) { const bk = book([0x7a2020, 0x204a2a, 0x2a2a5a, 0x6a4a20][Math.floor(r() * 4)], 0.8 + r() * 0.3); bk.position.set(x + b * 0.055, 0.33 + i * 0.55, 0); g.add(bk); }
  }
  return g;
}
export function crate(s = 1) { const m = mesh(G('box', 0.8, 0.6, 0.6), M(0x8a6a42, { tex: ['planks', 0.7, 0.5] }), 0, 0.3, 0); const g = grp(m); g.scale.setScalar(s); return g; }
export function sack(color = 0xc8b088) { return mesh(G('sphere', 0.3, 12, 10), M(color, { rough: 1, tex: ['fabric', 2, 2] }), 0, 0.28, 0, { s: [1, 1.1, 0.85] }); }
export function produceCrate(color, seed = 1) {
  const r = rng(seed); const g = crate(0.9);
  for (let i = 0; i < 14; i++) g.add(mesh(G('sphere', 0.08, 10, 8), M(color, { rough: 0.5 }), (r() - 0.5) * 0.6, 0.6 + r() * 0.1, (r() - 0.5) * 0.4, { cast: false }));
  return g;
}
export function cabbage() { const g = new THREE.Group(); for (let i = 0; i < 5; i++) g.add(mesh(G('sphere', 0.2 - i * 0.02, 10, 8), M(i % 2 ? 0x8ab04a : 0x6a9a3a, { rough: 0.8 }), 0, 0.15 + i * 0.01, 0, { s: [1.1 - i * 0.05, 0.8, 1.1 - i * 0.05], ry: i })); return g; }
export function copperPot(s = 1) {
  const g = new THREE.Group();
  g.add(mesh(lathe([[0.001, 0], [0.18, 0.01], [0.22, 0.1], [0.22, 0.25], [0.24, 0.27]], 20), M(0xc06a3a, { metal: 1, rough: 0.3, side: THREE.DoubleSide }), 0, 0, 0));
  g.add(mesh(G('cyl', 0.02, 0.02, 0.35, 6), M(0x3a2a1a), 0.38, 0.22, 0, { rz: Math.PI / 2 }));
  g.scale.setScalar(s);
  return g;
}
export function gasLamp(on = true) {
  const g = new THREE.Group();
  const iron = M(0x1e2224, { metal: 0.7, rough: 0.45 });
  g.add(mesh(G('cyl', 0.18, 0.24, 0.4, 10), iron, 0, 0.2, 0));
  g.add(mesh(G('cyl', 0.06, 0.08, 3.4, 10), iron, 0, 2.0, 0));
  g.add(mesh(G('box', 0.7, 0.04, 0.04), iron, 0, 3.5, 0));
  g.add(mesh(G('cyl', 0.16, 0.1, 0.1, 4), iron, 0, 3.6, 0, { ry: Math.PI / 4 }));
  const glass = glowMat(0xffc070, on ? 4 : 0);
  g.add(mesh(G('cyl', 0.22, 0.14, 0.5, 4, 1), glass, 0, 3.9, 0, { ry: Math.PI / 4, cast: false }));
  g.add(mesh(G('cone', 0.3, 0.25, 4), iron, 0, 4.27, 0, { ry: Math.PI / 4 }));
  g.add(mesh(G('sphere', 0.05, 8, 6), iron, 0, 4.42, 0));
  g.userData.glass = glass;
  g.userData.top = new THREE.Vector3(0, 3.9, 0);
  return g;
}
export function stall(color = 0xc02a2a, seed = 1) {
  const g = new THREE.Group();
  const wood = M(0x6a4a2a, { tex: ['planks', 1, 1] });
  g.add(mesh(G('box', 2.4, 0.9, 1.0), wood, 0, 0.45, 0));
  for (const [x, z] of [[-1.15, -0.45], [1.15, -0.45], [-1.15, 0.45], [1.15, 0.45]]) g.add(mesh(G('cyl', 0.04, 0.04, 2.3, 6), wood, x, 1.15, z));
  // striped awning
  const c = document.createElement('canvas'); c.width = 256; c.height = 8; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f2ead8' : '#' + new THREE.Color(color).getHexString(); x.fillRect(i * 32, 0, 32, 8); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const aw = mesh(G('box', 2.6, 0.04, 1.5), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 }), 0, 2.3, 0.2, { rx: 0.25 });
  g.add(aw);
  const r = rng(seed);
  const cols = [0xd84030, 0xe8a030, 0x8ab040, 0xe8d050, 0x7a3a8a];
  for (let i = 0; i < 3; i++) { const p = produceCrate(cols[Math.floor(r() * cols.length)], seed * 10 + i); p.position.set(-0.8 + i * 0.8, 0.9, 0.1); p.scale.setScalar(0.7); g.add(p); }
  return g;
}
export function throne() {
  const g = new THREE.Group();
  const gold = M(0xe0b040, { metal: 1, rough: 0.25 });
  const vel = M(0x8a1424, { rough: 0.7, tex: ['fabric', 2, 2] });
  g.add(mesh(G('box', 1.4, 0.5, 1.2), gold, 0, 0.25, 0));
  g.add(mesh(G('box', 1.2, 0.18, 1.0), vel, 0, 0.58, 0.05));
  g.add(mesh(G('box', 1.4, 2.4, 0.18), gold, 0, 1.6, -0.55));
  g.add(mesh(G('box', 1.1, 2.0, 0.06), vel, 0, 1.55, -0.44));
  for (const s of [-1, 1]) { g.add(mesh(G('box', 0.16, 0.5, 1.1), gold, s * 0.66, 0.85, 0)); g.add(mesh(G('sphere', 0.13, 12, 10), gold, s * 0.66, 2.9, -0.55)); }
  g.add(mesh(G('cone', 0.25, 0.5, 4), gold, 0, 3.0, -0.55, { ry: Math.PI / 4 }));
  return g;
}
export function closeStool() {
  // Velvet-covered box seat (historically the "close stool"). Kept tasteful: looks like a cushioned chest.
  const g = new THREE.Group();
  const vel = M(0x2a1a4a, { rough: 0.7, tex: ['fabric', 2, 2] });
  const gold = M(0xe0b040, { metal: 1, rough: 0.3 });
  g.add(mesh(G('box', 0.8, 0.55, 0.65), vel, 0, 0.3, 0));
  g.add(mesh(G('box', 0.86, 0.12, 0.7), M(0x8a1424, { rough: 0.7 }), 0, 0.63, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(mesh(G('sphere', 0.05, 8, 6), gold, x * 0.4, 0.04, z * 0.32));
  for (let i = 0; i < 8; i++) g.add(mesh(G('sphere', 0.02, 6, 4), gold, -0.35 + i * 0.1, 0.5, 0.33, { cast: false }));
  return g;
}
export function chandelier(n = 8, r = 1, glow = 3) {
  const g = new THREE.Group(); const gold = M(0xd0a040, { metal: 1, rough: 0.3 });
  g.add(mesh(G('torus', r, 0.04, 8, 32), gold, 0, 0, 0, { rx: Math.PI / 2 }));
  g.add(mesh(G('cyl', 0.02, 0.02, 3, 6), gold, 0, 1.5, 0));
  const flames = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const c = candle(glow); c.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.add(c); flames.push(c); }
  g.userData.flames = flames;
  return g;
}
export function banner(color = 0x8a1424, w = 1.2, h = 3) {
  const g = new THREE.Group();
  g.add(mesh(G('box', w, h, 0.03), M(color, { rough: 0.85, tex: ['fabric', 2, 4] }), 0, -h / 2, 0));
  g.add(mesh(G('cone', w / 2, 0.5, 3), M(color, { rough: 0.85 }), 0, -h - 0.1, 0, { rz: Math.PI, s: [1, 1, 0.05] }));
  g.add(mesh(G('cyl', 0.03, 0.03, w + 0.2, 6), M(0xd0a040, { metal: 1, rough: 0.3 }), 0, 0, 0.02, { rz: Math.PI / 2 }));
  g.add(mesh(G('sphere', 0.2, 12, 10), M(0xe0b040, { metal: 1, rough: 0.3 }), 0, -h * 0.45, 0.03, { s: [1, 1, 0.2] }));
  return g;
}
export function clockFace(hour = 5, minute = 0, r = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#f3ead2'; x.beginPath(); x.arc(256, 256, 250, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#2a2018'; x.lineWidth = 14; x.stroke();
  x.fillStyle = '#2a2018'; x.font = 'bold 54px Cinzel, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const num = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; x.save(); x.translate(256 + Math.cos(a) * 195, 256 + Math.sin(a) * 195); x.rotate(a + Math.PI / 2); x.fillText(num[i], 0, 0); x.restore(); }
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; x.lineWidth = i % 5 ? 2 : 5; x.beginPath(); x.moveTo(256 + Math.cos(a) * 232, 256 + Math.sin(a) * 232); x.lineTo(256 + Math.cos(a) * 244, 256 + Math.sin(a) * 244); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  g.add(mesh(G('circle', r, 48), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0xfff0c0, emissiveMap: t, emissiveIntensity: 0.35 }), 0, 0, 0, { cast: false }));
  g.add(mesh(G('torus', r, 0.06 * r, 8, 48), M(0xc8a040, { metal: 1, rough: 0.3 }), 0, 0, 0.01));
  const handM = M(0x1a1410, { rough: 0.4 });
  const hh = new THREE.Group(), mh = new THREE.Group(); hh.position.z = 0.02; mh.position.z = 0.03;
  hh.add(mesh(G('box', 0.07 * r, 0.5 * r, 0.02), handM, 0, 0.22 * r, 0, { cast: false }));
  mh.add(mesh(G('box', 0.04 * r, 0.78 * r, 0.02), handM, 0, 0.36 * r, 0, { cast: false }));
  g.add(hh, mh);
  g.userData.set = (h, m) => { mh.rotation.z = -(m / 60) * Math.PI * 2; hh.rotation.z = -((h % 12) / 12 + m / 720) * Math.PI * 2; };
  g.userData.set(hour, minute);
  return g;
}
export function clockTower(h = 18) {
  const g = new THREE.Group();
  const stone = M(0xa49a88, { tex: ['stone', 1, 4] });
  g.add(mesh(G('box', 3.6, h, 3.6), stone, 0, h / 2, 0));
  g.add(mesh(G('box', 4.2, 0.4, 4.2), stone, 0, h - 3.5, 0));
  g.add(mesh(G('box', 4.2, 0.4, 4.2), stone, 0, h + 0.2, 0));
  g.add(mesh(G('cone', 3.0, 6, 4), M(0x3a4a48, { tex: ['slate', 2, 3], metal: 0.3 }), 0, h + 3.4, 0, { ry: Math.PI / 4 }));
  const faces = [];
  for (let i = 0; i < 4; i++) { const f = clockFace(5, 0, 1.3); const a = (i * Math.PI) / 2; f.position.set(Math.sin(a) * 1.82, h - 1.8, Math.cos(a) * 1.82); f.rotation.y = a; g.add(f); faces.push(f); }
  g.userData.faces = faces;
  return g;
}
export function factory() {
  const g = new THREE.Group();
  const brick = M(0x7a3e30, { tex: ['brick', 6, 3] });
  g.add(mesh(G('box', 16, 8, 8), brick, 0, 4, 0));
  for (let i = 0; i < 4; i++) { const roof = roofSlabs(4.2, 8.4, 2, M(0x3a3a3e, { tex: ['slate', 2, 2] }), 0.1); roof.rotation.y = Math.PI / 2; roof.position.set(-6 + i * 4, 8, 0); g.add(roof); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) g.add(mesh(G('box', 1.0, 1.6, 0.05), WIN.warm, -7 + i * 2, 2 + j * 3.2, 4.02, { cast: false }));
  const stacks = [];
  for (const x of [-5, 1, 6]) { g.add(mesh(G('cyl', 0.7, 1.0, 16, 12), M(0x6a3428, { tex: ['brick', 2, 6] }), x, 8, -2)); stacks.push(new THREE.Vector3(x, 16.2, -2)); }
  const out = bake(g); out.userData.stacks = stacks; return out;
}
export function palace() {
  const g = new THREE.Group();
  const brick = M(0xa04a3a, { tex: ['brick', 10, 4] });
  const stone = M(0xd8ceb8, { tex: ['stone', 4, 1] });
  g.add(mesh(G('box', 30, 12, 10), brick, 0, 6, 0));
  for (let i = 0; i < 22; i++) g.add(mesh(G('box', 0.8, 1, 0.6), brick, -14.4 + i * 1.37, 12.5, 5));
  const tower = (x, z) => {
    g.add(mesh(G('cyl', 2.2, 2.3, 18, 8), brick, x, 9, z));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.add(mesh(G('box', 0.8, 1, 0.6), brick, x + Math.cos(a) * 2.2, 18.5, z + Math.sin(a) * 2.2, { ry: -a })); }
    g.add(mesh(G('sphere', 1.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x4a5a6a, { metal: 0.5, rough: 0.4 }), x, 18, z, { s: [1, 1.5, 1] }));
    g.add(mesh(G('cyl', 0.05, 0.05, 2, 6), M(0xe0b040, { metal: 1, rough: 0.3 }), x, 21.5, z));
  };
  tower(-15, 5); tower(15, 5); tower(-6, 5.5); tower(6, 5.5);
  g.add(mesh(G('box', 6, 7, 2), stone, 0, 3.5, 5.6));
  g.add(mesh(G('box', 3, 4.5, 0.3), M(0x3a2414, { tex: ['planks', 1, 1] }), 0, 2.25, 6.6));
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { if (Math.abs(i - 4) < 1) continue; g.add(mesh(G('box', 1.3, 2.2, 0.1), WIN.warm, -12 + i * 3, 3.5 + j * 4.5, 5.02, { cast: false })); g.add(mesh(G('box', 1.5, 0.2, 0.3), stone, -12 + i * 3, 2.3 + j * 4.5, 5.1)); }
  for (let i = 0; i < 6; i++) g.add(mesh(G('cyl', 0.35, 0.45, 3, 8), M(0x8a3a2a, { tex: ['brick', 1, 2] }), -12 + i * 4.8, 13.5, -2));
  return bake(g);
}

// Turnspit wheel (dog wheel) — returns group with .wheel to rotate.
export function dogWheel(r = 0.9) {
  const g = new THREE.Group();
  const wood = M(0x7a5a3a, { tex: ['planks', 1, 1] });
  const wheel = new THREE.Group(); g.add(wheel);
  for (const z of [-0.3, 0.3]) {
    wheel.add(mesh(G('torus', r, 0.04, 8, 40), wood, 0, 0, z));
    for (let i = 0; i < 8; i++) wheel.add(mesh(G('box', 0.04, r * 2, 0.04), wood, 0, 0, z, { rz: (i * Math.PI) / 8 }));
  }
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; wheel.add(mesh(G('box', 0.06, 0.03, 0.62), wood, Math.cos(a) * (r - 0.02), Math.sin(a) * (r - 0.02), 0, { rz: a })); }
  wheel.add(mesh(G('cyl', 0.05, 0.05, 0.9, 10), M(0x3a3a3a, { metal: 0.8, rough: 0.4 }), 0, 0, 0.1, { rx: Math.PI / 2 }));
  const pulley = mesh(G('cyl', 0.2, 0.2, 0.06, 20), M(0x5a4a3a), 0, 0, 0.55, { rx: Math.PI / 2 }); wheel.add(pulley);
  g.userData.wheel = wheel;
  return g;
}
