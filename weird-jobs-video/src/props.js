// Buildings and props, all procedural.
import * as THREE from 'three';
import { M, G, mesh, grp, lathe, bake, glowMat } from './mat.js';
import { rng } from './util.js';
import { tex } from './textures.js';
import { particles as FX_particles } from './fx.js';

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
  // door with frame, iron hinges, stone step
  const doorX = w / 2 - 0.9;
  g.add(mesh(G('box', 0.95, 1.8, 0.1), M([0x5a3a22, 0x3a4a2a, 0x6a2a1e, 0x4a3a2a][Math.floor(r() * 4)], { tex: ['planks', 0.6, 1] }), doorX, 1.3, d / 2 + 0.04));
  g.add(mesh(G('box', 1.15, 0.14, 0.16), timber, doorX, 2.27, d / 2 + 0.06));
  for (const sx of [-1, 1]) g.add(mesh(G('box', 0.12, 1.9, 0.16), timber, doorX + sx * 0.54, 1.35, d / 2 + 0.06));
  for (const hy of [0.75, 1.85]) g.add(mesh(G('box', 0.55, 0.05, 0.02), M(0x1e1e1e, { metal: 0.8, rough: 0.5 }), doorX - 0.18, hy, d / 2 + 0.1, { cast: false }));
  g.add(mesh(G('sphere', 0.04, 8, 6), M(0x222222, { metal: 1, rough: 0.4 }), w / 2 - 0.6, 1.3, d / 2 + 0.11, { cast: false }));
  g.add(mesh(G('box', 1.2, 0.18, 0.5), stone, doorX, 0.09, d / 2 + 0.3));
  // grime / damp band along the base of the plaster
  g.add(mesh(G('box', w + 0.02, 0.45, d + 0.02), M(new THREE.Color(plasterC).multiplyScalar(0.72).getHex(), { rough: 1, tex: ['plaster', w / 3, 0.2] }), 0, 0.62, 0, { cast: false }));
  // flower boxes under some ground-floor windows
  if (r() > 0.35) {
    const fx = -w / 2 + w / (2 * Math.max(1, Math.floor(w / 2))) + 0.6;
    g.add(mesh(G('box', 0.95, 0.2, 0.26), M(0x5a3a22, { tex: ['planks', 0.6, 0.2] }), fx, 0.82, d / 2 + 0.16));
    const fc = [0xd84050, 0xe8c040, 0xb050c0, 0xe87030];
    for (let k = 0; k < 6; k++) g.add(mesh(G('sphere', 0.07, 8, 6), M(k % 2 ? 0x4a7a2a : fc[Math.floor(r() * 4)], { rough: 0.8 }), fx - 0.38 + k * 0.15, 0.97, d / 2 + 0.16));
  }
  // iron lantern bracket by the door
  if (r() > 0.5) { g.add(mesh(G('box', 0.04, 0.04, 0.35), M(0x1e1e1e, { metal: 0.8 }), doorX + 0.75, 2.1, d / 2 + 0.18)); g.add(mesh(G('cyl', 0.07, 0.09, 0.22, 6), M(0x2a2622, { metal: 0.6 }), doorX + 0.75, 1.95, d / 2 + 0.33)); g.add(mesh(G('cyl', 0.055, 0.055, 0.15, 6), WIN[o.win ?? 'warm'], doorX + 0.75, 1.92, d / 2 + 0.33, { cast: false })); }
  // roof
  const rh = 1.8 + r() * 0.8;
  const roofMat = o.roof === 'thatch' ? M(0xc8a060, { tex: ['thatch', 1, 1], rough: 1 }) : M(0xb06040, { tex: ['rooftile', 1, 1], rough: 0.8 });
  const roof = roofSlabs(cw + 0.6, cd + 0.6, rh, roofMat, o.roof === 'thatch' ? 0.35 : 0.14);
  roof.position.set(0, y, (fl > 1 ? 0.35 : 0) / 2); g.add(roof);
  // gable ends
  const gab = mesh(gableGeom(cw - 0.05, cd - 0.05, rh - 0.1), plaster, 0, y, (fl > 1 ? 0.35 : 0) / 2); g.add(gab);
  // gutters on both eaves + a downpipe
  const gutM = M(0x2a2a2a, { metal: 0.6, rough: 0.5 });
  const zc = (fl > 1 ? 0.35 : 0) / 2;
  for (const sz of [-1, 1]) g.add(mesh(G('cyl', 0.07, 0.07, cw + 0.6, 8, 1, true, 0, Math.PI), gutM, 0, y - 0.02, zc + sz * (cd / 2 + 0.38), { rz: Math.PI / 2, rx: Math.PI }));
  g.add(mesh(G('cyl', 0.045, 0.045, y, 8), gutM, cw / 2 + 0.1, y / 2, zc + cd / 2 + 0.36));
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
  // gutter, downpipe, window box, door number
  const gutV = M(0x1e2022, { metal: 0.6, rough: 0.45 });
  g.add(mesh(G('cyl', 0.08, 0.08, w + 0.3, 8, 1, true, 0, Math.PI), gutV, 0, H + 0.32, d / 2 + 0.28, { rz: Math.PI / 2, rx: Math.PI }));
  g.add(mesh(G('cyl', 0.05, 0.05, H + 0.3, 8), gutV, w / 2 - 0.12, (H + 0.3) / 2, d / 2 + 0.12));
  for (let k = 0; k < 4; k++) g.add(mesh(G('box', 0.14, 0.04, 0.1), gutV, w / 2 - 0.12, 1 + k * (H / 4), d / 2 + 0.08, { cast: false }));
  if (r() > 0.4) {
    const bx = -w / 2 + ((Math.max(1, Math.round(w / 2.2)) - 0.5) * w) / Math.max(1, Math.round(w / 2.2));
    g.add(mesh(G('box', 1.1, 0.22, 0.3), M(0x3a2a1e, { tex: ['planks', 0.7, 0.2] }), bx, fh + 0.42, d / 2 + 0.2));
    for (let k = 0; k < 7; k++) g.add(mesh(G('sphere', 0.07, 8, 6), M(k % 2 ? 0x3a6a2a : [0xd84050, 0xe8e0d0, 0xc050a0][k % 3], { rough: 0.8 }), bx - 0.45 + k * 0.15, fh + 0.58, d / 2 + 0.2, { cast: false }));
  }
  g.add(mesh(G('box', 0.16, 0.12, 0.02), M(0xc8a040, { metal: 1, rough: 0.3 }), dx, 2.15, d / 2 + 0.09, { cast: false }));
  g.add(mesh(G('box', 0.3, 0.04, 0.08), M(0x1e2022, { metal: 0.8 }), dx - 0.55, 0.62, d / 2 + 0.52, { cast: false })); // boot scraper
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
// Bed with a draped, deformable blanket. bed.userData.drape(sit) reshapes it over a lying sleeper
// (torso, legs, raised toes), with folds and edges hanging over the mattress; sit 0..1 bunches it at the waist.
export function bed({ occupied = false } = {}) {
  const g = new THREE.Group();
  const wood = M(0x4a3020, { tex: ['planks', 1, 1] });
  g.add(mesh(G('box', 1.3, 0.35, 2.1), wood, 0, 0.3, 0));
  g.add(mesh(G('box', 1.4, 1.2, 0.1), wood, 0, 0.6, -1.05));
  g.add(mesh(G('box', 1.4, 0.7, 0.1), wood, 0, 0.35, 1.05));
  for (const sx of [-1, 1]) { g.add(mesh(G('cyl', 0.05, 0.05, 1.35, 10), wood, sx * 0.66, 0.68, -1.06)); g.add(mesh(G('sphere', 0.07, 10, 8), wood, sx * 0.66, 1.38, -1.06)); g.add(mesh(G('cyl', 0.05, 0.05, 0.85, 10), wood, sx * 0.66, 0.43, 1.06)); }
  g.add(mesh(G('box', 1.2, 0.2, 2.0), M(0xd8d0c0, { rough: 1, tex: ['linen', 3, 4] }), 0, 0.55, 0));
  // pillow: soft lathe-ish shape
  g.add(mesh(G('sphere', 0.3, 20, 12), M(0xe0dacc, { rough: 1, tex: ['linen', 2, 2] }), 0, 0.72, -0.78, { s: [1.7, 0.33, 0.75] }));
  // blanket
  const W = 1.2 + 0.7, Lb = 1.45 + 0.35, NX = 44, NZ = 44;
  const geo = new THREE.PlaneGeometry(W, Lb, NX, NZ); geo.rotateX(-Math.PI / 2);
  const p0 = geo.attributes.position.array.slice();
  const blanket = new THREE.Mesh(geo, M(0x7a2a2a, { rough: 0.95, tex: ['wool', 6, 6], normalScale: 1.2, side: THREE.DoubleSide }));
  blanket.castShadow = true; blanket.receiveShadow = true;
  blanket.position.set(0, 0, 0.3 + 0.175); g.add(blanket);
  // folded-back top hem
  const hem = mesh(G('cap', 0.035, 1.2, 6, 12), M(0xd8d0c0, { rough: 1, tex: ['linen', 2, 1] }), 0, 0, 0, { rz: Math.PI / 2 }); g.add(hem);
  const gauss = (v, s) => Math.exp(-(v * v) / (s * s));
  const drape = (sit = 0, occ = occupied) => {
    const pos = geo.attributes.position;
    const zTop = -0.425 + sit * 0.55; // the hem slides down to the lap as he sits up
    for (let i = 0; i < pos.count; i++) {
      const x = p0[i * 3], zl = p0[i * 3 + 2];
      let z = zl + 0.475; // bed space z (blanket centre at 0.475)
      // compress the top edge toward the lap when sitting
      const span = 1.0 - zTop; const u = (zl + Lb / 2) / Lb; z = zTop + u * (1.0 + 0.35 - zTop) - 0.0;
      const ax = Math.abs(x), outX = Math.max(0, ax - 0.6), outZ = Math.max(0, z - 1.0);
      let y = 0.665;
      if (occ) {
        const plateau = (v, half, soft) => (Math.abs(v) < half ? 1 : gauss(Math.abs(v) - half, soft));
        const torso = (z < 0.3 ? 1 : gauss(z - 0.3, 0.12)) * plateau(x, 0.4, 0.09) * 0.44 * (1 - sit);
        const lap = gauss(z - 0.32, 0.18) * gauss(x, 0.3) * 0.3 * sit;
        const legs = (z > 0.2 ? 1 : 0) * gauss(z - 1.2, 0.9) * (gauss(ax - 0.11, 0.085) * 0.31 + gauss(x, 0.2) * 0.12);
        const toes = gauss(z - 0.86, 0.12) * plateau(x, 0.2, 0.08) * 0.46;
        y += Math.max(torso, lap, legs, toes);
      }
      y += Math.sin(x * 23 + z * 9) * 0.008 + Math.sin(z * 17 - x * 5) * 0.006; // wrinkles
      const drop = Math.min(0.42, Math.hypot(outX, outZ) * 2.2);
      y -= drop + Math.max(0, Math.hypot(outX, outZ) - 0.2) * 0.4;
      const xx = x + Math.sign(x) * Math.min(outX, 0.2) * -0.35 + Math.sin(z * 30) * outX * 0.05; // hanging edge folds
      pos.setXYZ(i, xx, y, z - 0.475);
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
    hem.position.set(0, 0.665 + (occ ? Math.max(0.44 * (1 - sit), 0.3 * sit) : 0) + 0.025, zTop + 0.02); hem.scale.set(1, 1.18, 1); hem.visible = sit < 0.2;
  };
  drape(0, occupied);
  g.userData = { blanket, drape };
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
  const iron = M(0x1e2224, { metal: 0.7, rough: 0.42 });
  // ornate fluted base, collars, tapered post, crossbar (ladder rest), lantern, finial
  g.add(mesh(lathe([[0.001, 0], [0.26, 0], [0.26, 0.08], [0.2, 0.14], [0.22, 0.2], [0.16, 0.34], [0.13, 0.62], [0.16, 0.68], [0.1, 0.74], [0.001, 0.74]], 16), iron, 0, 0, 0));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.add(mesh(G('box', 0.025, 0.36, 0.025), iron, Math.cos(a) * 0.15, 0.44, Math.sin(a) * 0.15, { ry: -a, rz: Math.cos(a) * 0.05, rx: -Math.sin(a) * 0.05, cast: false })); }
  g.add(mesh(G('cyl', 0.055, 0.075, 2.8, 12), iron, 0, 2.1, 0));
  for (const y of [1.2, 2.6, 3.42]) g.add(mesh(G('torus', 0.07, 0.016, 6, 16), iron, 0, y, 0, { rx: Math.PI / 2, cast: false }));
  g.add(mesh(G('box', 0.72, 0.035, 0.035), iron, 0, 3.32, 0));
  for (const sx of [-1, 1]) g.add(mesh(G('sphere', 0.03, 8, 6), iron, sx * 0.36, 3.32, 0, { cast: false }));
  for (const sx of [-1, 1]) g.add(mesh(G('torus', 0.09, 0.01, 4, 12, Math.PI), iron, sx * 0.09, 3.42, 0, { rz: sx > 0 ? 0 : Math.PI, cast: false })); // scrolls
  // lantern: square frame, four glass panes, inner gas mantle, roof and finial
  g.add(mesh(G('cyl', 0.13, 0.08, 0.1, 4), iron, 0, 3.56, 0, { ry: Math.PI / 4 }));
  const glassPane = new THREE.MeshPhysicalMaterial({ color: 0xfff4e0, roughness: 0.08, transmission: 0.8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; g.add(mesh(G('plane', 0.24, 0.42), glassPane, Math.sin(a) * 0.15, 3.86, Math.cos(a) * 0.15, { ry: a, cast: false })); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; g.add(mesh(G('box', 0.02, 0.48, 0.02), iron, Math.sin(a) * 0.205, 3.86, Math.cos(a) * 0.205, { cast: false })); }
  const glass = glowMat(0xffc070, on ? 1.6 : 0);
  g.add(mesh(G('sphere', 0.05, 12, 8), glass, 0, 3.82, 0, { s: [1, 1.3, 1], cast: false }));
  g.add(mesh(G('cone', 0.29, 0.2, 4), iron, 0, 4.2, 0, { ry: Math.PI / 4 }));
  g.add(mesh(G('cyl', 0.03, 0.04, 0.12, 8), iron, 0, 4.35, 0));
  g.add(mesh(G('sphere', 0.045, 8, 6), iron, 0, 4.44, 0));
  g.userData.glass = glass;
  g.userData.top = new THREE.Vector3(0, 3.86, 0);
  g.userData.mouth = new THREE.Vector3(0, 3.6, 0); // opening under the lantern where the wick hook goes in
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

// ---------- Revision 1: street dressing ----------
export function bench() {
  const g = new THREE.Group(); const w = M(0x6a4a2e, { tex: ['planks', 1, 0.3] }), iron = M(0x1e1e1e, { metal: 0.7, rough: 0.5 });
  for (let i = 0; i < 3; i++) g.add(mesh(G('box', 1.6, 0.04, 0.11), w, 0, 0.45, -0.13 + i * 0.13));
  for (let i = 0; i < 2; i++) g.add(mesh(G('box', 1.6, 0.1, 0.035), w, 0, 0.62 + i * 0.14, -0.24, { rx: -0.15 }));
  for (const sx of [-1, 1]) { g.add(mesh(G('box', 0.05, 0.45, 0.4), iron, sx * 0.7, 0.22, -0.02)); g.add(mesh(G('box', 0.05, 0.5, 0.05), iron, sx * 0.7, 0.68, -0.25, { rx: -0.15 })); }
  return g;
}
export function pottedPlant(seed = 1, s = 1) {
  const r = rng(seed); const g = new THREE.Group();
  g.add(mesh(lathe([[0.001, 0], [0.16, 0], [0.22, 0.32], [0.24, 0.34], [0.001, 0.34]], 16), M([0xa0502e, 0x8a4a2e, 0x6a6a6a][Math.floor(r() * 3)], { rough: 0.85 }), 0, 0, 0));
  const leaf = M([0x3f6a2c, 0x4f7a32, 0x2f5a2a][Math.floor(r() * 3)], { rough: 0.85 });
  for (let i = 0; i < 9; i++) g.add(mesh(G('ico', 0.13 + r() * 0.06, 1), leaf, (r() - 0.5) * 0.25, 0.42 + r() * 0.25, (r() - 0.5) * 0.25));
  if (r() > 0.5) for (let i = 0; i < 5; i++) g.add(mesh(G('sphere', 0.035, 8, 6), M([0xd84050, 0xf0d040, 0xe8e0f0][i % 3]), (r() - 0.5) * 0.3, 0.55 + r() * 0.2, (r() - 0.5) * 0.3, { cast: false }));
  g.scale.setScalar(s); return g;
}
export function hangingSign(color = 0x7a2a1e, seed = 1) {
  const g = new THREE.Group(); const iron = M(0x1e1e1e, { metal: 0.7, rough: 0.5 });
  g.add(mesh(G('box', 0.05, 0.05, 1.0), iron, 0, 0, 0.5));
  g.add(mesh(G('box', 0.03, 0.4, 0.03), iron, 0, -0.2, 0.05, { rx: 0.9 }));
  const board = new THREE.Group(); board.position.set(0, -0.05, 0.8); g.add(board);
  for (const z of [-0.25, 0.25]) board.add(mesh(G('cyl', 0.006, 0.006, 0.15, 4), iron, 0, -0.07, z, { cast: false }));
  board.add(mesh(G('box', 0.05, 0.5, 0.62), M(color, { tex: ['planks', 0.3, 0.5], rough: 0.8 }), 0, -0.4, 0));
  board.add(mesh(G('box', 0.055, 0.42, 0.54), M(0x2a1a10, { rough: 0.8 }), 0, -0.4, 0, { s: [1, 1, 1], cast: false }));
  const emblem = [G('sphere', 0.12, 12, 8), G('torus', 0.1, 0.035, 8, 16), G('cone', 0.12, 0.24, 4)][seed % 3];
  board.add(mesh(emblem, M(0xd8b04a, { metal: 0.8, rough: 0.35 }), 0.035, -0.4, 0, { ry: Math.PI / 2, s: [1, 1, 0.3], cast: false }));
  g.userData.board = board;
  return g;
}
export function lanternPost(on = true) {
  const g = new THREE.Group(); const wood = M(0x4a3420, { tex: ['planks', 0.2, 1] }), iron = M(0x1e1e1e, { metal: 0.7, rough: 0.5 });
  g.add(mesh(G('box', 0.14, 2.6, 0.14), wood, 0, 1.3, 0));
  g.add(mesh(G('box', 0.5, 0.08, 0.08), wood, 0.22, 2.5, 0));
  const lan = lantern(on ? 1.6 : 0); lan.position.set(0.42, 2.12, 0); g.add(lan);
  g.add(mesh(G('cyl', 0.004, 0.004, 0.08, 4), iron, 0.42, 2.46, 0, { cast: false }));
  g.userData.glass = lan.userData.glass;
  return g;
}
export function flowerBox(w = 1.0, seed = 1) {
  const r = rng(seed); const g = new THREE.Group();
  g.add(mesh(G('box', w, 0.22, 0.28), M(0x5a3a22, { tex: ['planks', w * 0.6, 0.2] }), 0, 0.11, 0));
  g.add(mesh(G('box', w - 0.06, 0.04, 0.22), M(0x3a2818, { tex: ['soil', 1, 0.3] }), 0, 0.21, 0));
  const fc = [0xd84050, 0xe8c040, 0xb050c0, 0xe87030, 0xe8e0e0];
  for (let k = 0; k < Math.round(w * 9); k++) { const x = -w / 2 + 0.06 + (k / (w * 9)) * (w - 0.12); g.add(mesh(G('cyl', 0.006, 0.006, 0.14, 3), M(0x3a6a2a), x, 0.28, (r() - 0.5) * 0.14, { cast: false })); g.add(mesh(G('sphere', 0.045, 8, 6), M(fc[Math.floor(r() * 5)], { rough: 0.7 }), x, 0.36, (r() - 0.5) * 0.14, { s: [1, 0.6, 1], cast: false })); g.add(mesh(G('ico', 0.05, 0), M(0x4a7a2a), x + 0.03, 0.27, (r() - 0.5) * 0.15, { cast: false })); }
  return g;
}
export function crateStack(seed = 1) {
  const r = rng(seed); const g = new THREE.Group();
  const a = crate(1); g.add(a);
  const b = crate(0.85); b.position.set(0.1, 0.6, 0.02); b.rotation.y = r() * 0.4; g.add(b);
  if (r() > 0.4) { const s = sack(); s.position.set(0.75, 0, 0.1); g.add(s); }
  if (r() > 0.5) { const s = sack(0xb09870); s.position.set(-0.7, 0, 0.15); s.rotation.y = 1; g.add(s); }
  for (let i = 0; i < 4; i++) g.add(mesh(G('sphere', 0.07, 8, 6), M([0xd84030, 0x8ab040, 0xe8a030][i % 3], { rough: 0.5 }), 0.1 + (i - 1.5) * 0.12, 1.07, 0.02, { cast: false }));
  return g;
}
export function woodPile(seed = 1) {
  const g = new THREE.Group(); const logM = M(0x6a4a2e, { rough: 0.9 }), endM = M(0xc8a070, { rough: 0.9 });
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) {
    const x = -0.45 + i * 0.3 + row * 0.15, y = 0.13 + row * 0.24;
    g.add(mesh(G('cyl', 0.12, 0.12, 1.1, 10), logM, x, y, 0, { rx: Math.PI / 2 }));
    g.add(mesh(G('circle', 0.115, 10), endM, x, y, 0.551, { cast: false }));
  }
  return g;
}
// Whole roast pig on a spit: crisp browned skin with fat sheen, legs, ears, apple; spit rod runs through it.
export function roastPig(s = 1) {
  const g = new THREE.Group();
  const skin = new THREE.MeshPhysicalMaterial({ ...tex('leather', 2, 2), color: 0xc06a2c, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.35, sheen: 0.3, sheenColor: new THREE.Color(0xffb060) });
  skin.normalScale = new THREE.Vector2(1.6, 1.6);
  const dark = new THREE.MeshPhysicalMaterial({ ...tex('leather', 3, 3), color: 0x5a2a10, roughness: 0.5, clearcoat: 0.5 });
  const bodyG = lathe([[0.001, -0.62], [0.14, -0.6], [0.26, -0.45], [0.32, -0.2], [0.33, 0.05], [0.3, 0.3], [0.22, 0.48], [0.12, 0.58], [0.001, 0.6]], 28);
  g.add(mesh(bodyG, skin, 0, 0, 0, { rz: Math.PI / 2, s: [0.9, 1, 1] }));
  // scored crackling lines along the back
  for (let i = 0; i < 9; i++) g.add(mesh(G('torus', 0.31 - Math.abs(i - 4) * 0.012, 0.006, 4, 24, Math.PI), dark, -0.4 + i * 0.1, 0, 0, { ry: Math.PI / 2, cast: false }));
  // head
  const head = new THREE.Group(); head.position.set(0.62, 0.0, 0); g.add(head);
  head.add(mesh(G('sphere', 0.17, 18, 14), skin, 0, 0, 0, { s: [1.1, 0.9, 0.9] }));
  head.add(mesh(G('cyl', 0.07, 0.09, 0.14, 14), skin, 0.18, -0.02, 0, { rz: Math.PI / 2 }));
  head.add(mesh(G('cyl', 0.068, 0.068, 0.01, 14), dark, 0.255, -0.02, 0, { rz: Math.PI / 2, cast: false }));
  for (const sz of [-1, 1]) { head.add(mesh(G('cone', 0.06, 0.12, 8), dark, 0.0, 0.14, sz * 0.09, { rz: -0.6, rx: sz * 0.3 })); head.add(mesh(G('sphere', 0.012, 6, 4), M(0x1a0e08), 0.12, 0.05, sz * 0.08, { cast: false })); }
  head.add(mesh(G('sphere', 0.07, 14, 10), M(0xc8281e, { rough: 0.35, clearcoat: 1 }), 0.29, -0.05, 0));
  head.add(mesh(G('cyl', 0.006, 0.006, 0.05, 4), M(0x4a3a1a), 0.3, 0.02, 0, { cast: false }));
  // trussed legs
  for (const [x, z] of [[-0.35, 0.16], [-0.35, -0.16], [0.3, 0.15], [0.3, -0.15]]) { g.add(mesh(G('cap', 0.06, 0.22, 6, 10), skin, x, -0.2, z, { rz: x < 0 ? -1.1 : 1.1 })); g.add(mesh(G('sphere', 0.04, 8, 6), dark, x + (x < 0 ? -0.15 : 0.15), -0.28, z, { cast: false })); }
  // twine bindings
  for (const x of [-0.25, 0.05, 0.35]) g.add(mesh(G('torus', 0.315, 0.008, 4, 28), M(0xc8b080, { rough: 1 }), x, 0, 0, { ry: Math.PI / 2, cast: false }));
  g.scale.setScalar(s);
  return g;
}

// Glass specimen jar with water: real transmission (refraction) glass, cork stopper.
// userData.inner = interior bounds in jar-local units for confining creatures.
export function leechJar(s = 1) {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xeef6f2, roughness: 0.04, metalness: 0, transmission: 1, ior: 1.5, thickness: 0.02, transparent: true, opacity: 1, side: THREE.DoubleSide });
  g.add(mesh(lathe([[0.001, 0], [0.12, 0], [0.14, 0.04], [0.14, 0.26], [0.105, 0.3], [0.1, 0.33], [0.112, 0.345], [0.1, 0.355]], 28), glass, 0, 0, 0, { cast: false }));
  const water = new THREE.MeshPhysicalMaterial({ color: 0x9ab8a0, roughness: 0.1, transmission: 0.75, ior: 1.33, thickness: 0.2, transparent: true, opacity: 0.55, depthWrite: false });
  g.add(mesh(G('cyl', 0.128, 0.128, 0.24, 24), water, 0, 0.142, 0, { cast: false }));
  g.add(mesh(G('cyl', 0.095, 0.085, 0.06, 16), M(0xa07a50, { rough: 0.9, tex: ['leather', 0.5, 0.5] }), 0, 0.37, 0));
  g.userData.inner = { r: 0.118, y0: 0.035, y1: 0.24 };
  g.scale.setScalar(s);
  return g;
}

// ---------- underwater flora ----------
// Eelgrass: long ribbons whose vertices sway; update(t) bends them.
export function eelgrass(n = 60, spread = 10, seed = 3) {
  const r = rng(seed); const g = new THREE.Group(); const items = [];
  const mat = M(0x4a8a3a, { rough: 0.6, side: THREE.DoubleSide });
  const mat2 = M(0x6a9a40, { rough: 0.6, side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) {
    const h = 1.0 + r() * 1.8, w = 0.035 + r() * 0.03;
    const geo = new THREE.PlaneGeometry(w, h, 1, 14); geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, r() > 0.5 ? mat : mat2); m.castShadow = false; m.receiveShadow = true;
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
    m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 1.5); m.rotation.y = r() * Math.PI;
    m.userData = { base: geo.attributes.position.array.slice(), h, ph: r() * 10 };
    g.add(m); items.push(m);
  }
  g.userData.update = (t) => items.forEach((m) => {
    const p = m.geometry.attributes.position, b = m.userData.base, h = m.userData.h;
    for (let i = 0; i < p.count; i++) { const y = b[i * 3 + 1], k = y / h; p.setX(i, b[i * 3] + Math.sin(t * 1.1 + m.userData.ph + k * 2.5) * 0.25 * k * k); p.setZ(i, Math.sin(t * 0.8 + m.userData.ph + k * 2) * 0.18 * k * k); }
    p.needsUpdate = true; m.geometry.computeVertexNormals();
  });
  return g;
}
// Branching pondweed / waterweed: segmented stems with whorls of small leaves; sway by rotating segments.
export function pondweed(n = 18, spread = 9, seed = 5, kind = 'pondweed') {
  const r = rng(seed); const g = new THREE.Group(); const stems = [];
  const stemM = M(0x3a6a2a, { rough: 0.7 }), leafM = M(kind === 'pondweed' ? 0x5a8a2a : 0x3a7a3a, { rough: 0.6 });
  for (let i = 0; i < n; i++) {
    const root = new THREE.Group(); const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
    root.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 1.5); g.add(root);
    let parent = root; const segs = [];
    const nseg = 5 + Math.floor(r() * 5), sl = 0.18 + r() * 0.1;
    for (let k = 0; k < nseg; k++) {
      const seg = new THREE.Group(); seg.position.y = k ? sl : 0; parent.add(seg);
      seg.add(mesh(G('cyl', 0.008, 0.01, sl, 5), stemM, 0, sl / 2, 0, { cast: false }));
      const nl = kind === 'pondweed' ? 2 : 4;
      for (let j = 0; j < nl; j++) { const la = (j / nl) * Math.PI * 2 + k; seg.add(mesh(G('sphere', 1, 6, 4), leafM, Math.cos(la) * 0.04, sl * 0.9, Math.sin(la) * 0.04, { s: kind === 'pondweed' ? [0.05, 0.012, 0.022] : [0.03, 0.006, 0.01], ry: -la, rz: 0.4, cast: false })); }
      if (kind === 'pondweed' && k > 2 && r() > 0.6) { const br = new THREE.Group(); br.position.y = sl; br.rotation.z = (r() - 0.5) * 1.4; seg.add(br); br.add(mesh(G('cyl', 0.006, 0.008, sl * 1.5, 5), stemM, 0, sl * 0.75, 0, { cast: false })); br.add(mesh(G('sphere', 1, 6, 4), leafM, 0, sl * 1.4, 0, { s: [0.05, 0.012, 0.022], cast: false })); }
      segs.push(seg); parent = seg;
    }
    stems.push({ segs, ph: r() * 6 });
  }
  g.userData.update = (t) => stems.forEach(({ segs, ph }) => segs.forEach((s, k) => { s.rotation.z = Math.sin(t * 0.9 + ph + k * 0.5) * 0.09; s.rotation.x = Math.sin(t * 0.7 + ph * 1.3 + k * 0.4) * 0.06; }));
  return g;
}
// Lily stems rising to pads on the surface (seen from below).
export function lilies(n = 10, surfaceY = 5, spread = 8, seed = 7) {
  const r = rng(seed); const g = new THREE.Group(); const items = [];
  const stemM = M(0x5a7a3a, { rough: 0.7 }), padM = M(0x3a6a2a, { rough: 0.6, side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread, x = Math.cos(a) * d, z = Math.sin(a) * d - 1.5;
    const top = new THREE.Vector3(x + (r() - 0.5) * 1.2, surfaceY - 0.02, z + (r() - 0.5) * 1.2);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0, z), new THREE.Vector3(x + (r() - 0.5) * 0.6, surfaceY * 0.5, z + (r() - 0.5) * 0.6), top]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.012, 5), stemM); g.add(stem);
    const pad = mesh(G('circle', 0.35 + r() * 0.2, 20, 0.2, Math.PI * 2 - 0.4), padM, top.x, top.y, top.z, { rx: -Math.PI / 2, rz: r() * 6, cast: false }); g.add(pad);
    items.push({ pad, ph: r() * 6, y: top.y });
  }
  g.userData.update = (t) => items.forEach(({ pad, ph, y }) => { pad.position.y = y + Math.sin(t * 0.8 + ph) * 0.02; });
  return g;
}
export function mossyRock(seed = 1, s = 1) {
  const g = new THREE.Group(); const r0 = rock(seed, s); g.add(r0);
  g.add(mesh(G('sphere', 1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), M(0x4a7a2a, { rough: 1, tex: ['grass', 1, 1], normalScale: 1.5 }), 0, s * 0.18, 0, { s: [s * 0.95, s * 0.55, s * 0.95], cast: false }));
  return g;
}
export function lakeBed(spread = 14, seed = 9) {
  const r = rng(seed); const g = new THREE.Group();
  const peb = new THREE.InstancedMesh(G('dodeca', 0.05, 0), M(0x8a8070, { rough: 0.8 }), 400);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < 400; i++) { const s = 0.4 + r() * 1.4; peb.setMatrixAt(i, m4.compose(p.set((r() - 0.5) * spread * 2, 0.01, (r() - 0.5) * spread * 2 - 1.5), q.setFromEuler(new THREE.Euler(r() * 3, r() * 3, 0)), sc.set(s, s * 0.6, s))); peb.setColorAt(i, col.setHSL(0.08 + r() * 0.05, 0.15, 0.3 + r() * 0.25)); }
  peb.receiveShadow = true; g.add(peb);
  const twigM = M(0x3a2a1a, { rough: 0.9 });
  for (let i = 0; i < 24; i++) { const l = 0.3 + r() * 0.8; const tw = mesh(G('cyl', 0.012, 0.018, l, 5), twigM, (r() - 0.5) * spread * 1.6, 0.02, (r() - 0.5) * spread * 1.6 - 1.5, { rz: Math.PI / 2, ry: r() * 6, cast: false }); g.add(tw); if (r() > 0.5) tw.add(mesh(G('cyl', 0.006, 0.008, l * 0.4, 4), twigM, 0, l * 0.2, 0, { rz: 0.8, cast: false })); }
  return g;
}
// Small freshwater fish (school), update(t) swims them on looping paths.
export function fishSchool(n = 10, seed = 11) {
  const r = rng(seed); const g = new THREE.Group(); const fish = [];
  const bodyM = new THREE.MeshPhysicalMaterial({ color: 0x8a9a7a, roughness: 0.3, metalness: 0.4, clearcoat: 0.6 });
  const finM = M(0xa07a5a, { rough: 0.6, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) {
    const f = new THREE.Group();
    f.add(mesh(G('sphere', 0.06, 12, 8), bodyM, 0, 0, 0, { s: [0.45, 0.7, 1.6], cast: false }));
    const tail = new THREE.Group(); tail.position.z = -0.09; f.add(tail);
    tail.add(mesh(G('cone', 0.035, 0.07, 3), finM, 0, 0, -0.03, { rx: -Math.PI / 2, s: [0.15, 1, 1], cast: false }));
    f.add(mesh(G('cone', 0.02, 0.05, 3), finM, 0, 0.045, -0.01, { s: [0.1, 1, 1], cast: false }));
    f.add(mesh(G('sphere', 0.008, 6, 4), M(0x111111), 0.022, 0.012, 0.06, { cast: false })); f.add(mesh(G('sphere', 0.008, 6, 4), M(0x111111), -0.022, 0.012, 0.06, { cast: false }));
    g.add(f); fish.push({ f, tail, off: [r() - 0.5, r() - 0.5, r() - 0.5], ph: r() });
  }
  g.userData.update = (t) => fish.forEach(({ f, tail, off, ph }, i) => {
    const a = t * 0.3 + ph * 0.3;
    const cx = Math.cos(a) * 3, cz = Math.sin(a) * 2 - 1.5;
    f.position.set(cx + off[0] * 0.8, 1.6 + Math.sin(a * 2) * 0.3 + off[1] * 0.5, cz + off[2] * 0.8);
    f.rotation.y = Math.atan2(-3 * Math.sin(a), 2 * Math.cos(a)); tail.rotation.y = Math.sin(t * 14 + i) * 0.5;
  });
  return g;
}

// ---------- Revision 1: formal garden ----------
const leafy = (c = 0x3e6a2a, r = 3) => M(c, { tex: ['leaves', r, r], rough: 0.85, normalScale: 1.4 });
export function hedge(len = 6, h = 1.2, w = 1.0, seed = 1) {
  const r = rng(seed); const g = new THREE.Group(); const m = leafy(0x3a6428, Math.max(1, len / 1.5));
  g.add(mesh(G('box', len, h, w), m, 0, h / 2, 0));
  for (let i = 0; i < Math.round(len * 3); i++) g.add(mesh(G('ico', 0.22 + r() * 0.12, 1), m, -len / 2 + r() * len, h - 0.05 + r() * 0.1, (r() - 0.5) * w * 0.9, { s: [1, 0.6, 1] }));
  for (let i = 0; i < Math.round(len * 2); i++) { const sz = r() > 0.5 ? 1 : -1; g.add(mesh(G('ico', 0.18 + r() * 0.1, 1), m, -len / 2 + r() * len, 0.2 + r() * (h - 0.3), sz * w / 2, { s: [1, 1, 0.5], cast: false })); }
  return bake(g);
}
export function topiary(kind = 'cone', seed = 1) {
  const g = new THREE.Group(); const m = leafy(0x34602a, 2);
  const pot = M(0xb8aa90, { tex: ['stone', 1, 0.5] });
  g.add(mesh(lathe([[0.001, 0], [0.42, 0], [0.5, 0.1], [0.42, 0.18], [0.5, 0.65], [0.58, 0.7], [0.001, 0.7]], 20), pot, 0, 0, 0));
  g.add(mesh(G('cyl', 0.06, 0.08, 0.6, 8), M(0x5a3a22), 0, 0.95, 0));
  if (kind === 'cone') g.add(mesh(G('cone', 0.7, 2.2, 18), m, 0, 2.2, 0));
  if (kind === 'ball') { g.add(mesh(G('sphere', 0.65, 20, 14), m, 0, 1.75, 0)); }
  if (kind === 'tiers') for (let i = 0; i < 3; i++) g.add(mesh(G('sphere', 0.55 - i * 0.13, 18, 12), m, 0, 1.45 + i * 0.85, 0, { s: [1, 0.85, 1] }));
  if (kind === 'spiral') for (let i = 0; i < 14; i++) { const a = i * 0.85; g.add(mesh(G('sphere', 0.34 - i * 0.017, 12, 10), m, Math.cos(a) * (0.42 - i * 0.022), 1.2 + i * 0.16, Math.sin(a) * (0.42 - i * 0.022))); }
  return g;
}
export function roseBush(seed = 1, color = 0xc8203a) {
  const r = rng(seed); const g = new THREE.Group(); const m = leafy(0x2e5a24, 1.5);
  for (let i = 0; i < 6; i++) g.add(mesh(G('ico', 0.32 + r() * 0.15, 1), m, (r() - 0.5) * 0.7, 0.35 + r() * 0.35, (r() - 0.5) * 0.7));
  const cols = [color, 0xe86080, 0xf0e0d8, 0xd83050];
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, rr = 0.3 + r() * 0.25, y = 0.4 + r() * 0.45;
    const c = M(cols[Math.floor(r() * (r() > 0.7 ? 4 : 2))], { rough: 0.6 });
    const rose = new THREE.Group(); rose.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
    for (let k = 0; k < 5; k++) rose.add(mesh(G('sphere', 0.045 - k * 0.005, 8, 6), c, Math.cos(k * 2.4) * 0.025, k * 0.008, Math.sin(k * 2.4) * 0.025, { s: [1, 0.6, 1], cast: false }));
    g.add(rose);
  }
  return bake(g);
}
export function flowerBed(w = 4, d = 1.4, seed = 1) {
  const r = rng(seed); const g = new THREE.Group();
  const edge = M(0xa89a80, { tex: ['stone', 2, 0.2] });
  for (const sz of [-1, 1]) g.add(mesh(G('box', w + 0.2, 0.18, 0.12), edge, 0, 0.09, sz * (d / 2 + 0.06)));
  for (const sx of [-1, 1]) g.add(mesh(G('box', 0.12, 0.18, d), edge, sx * (w / 2 + 0.06), 0.09, 0));
  g.add(mesh(G('box', w, 0.1, d), M(0x3a2818, { tex: ['soil', w / 2, d / 2] }), 0, 0.06, 0));
  const palettes = [[0xd84050, 0xe86080], [0xe8c040, 0xf0a030], [0x8050c0, 0xb070d8], [0xf0f0f0, 0xe8d8e0], [0x3060c8, 0x6a8ad8]];
  const n = Math.round(w * d * 26);
  const stem = new THREE.InstancedMesh(G('cyl', 0.008, 0.008, 1, 3), M(0x3a6a2a), n), bloom = new THREE.InstancedMesh(G('sphere', 0.05, 8, 6), M(0xffffff, { rough: 0.6 }), n), lf = new THREE.InstancedMesh(G('ico', 0.07, 0), leafy(0x3a6a2a, 0.5), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * (w - 0.15), z = (r() - 0.5) * (d - 0.15), h = 0.25 + r() * 0.3;
    const band = Math.floor(((x / w) + 0.5) * 3 + (z > 0 ? 0.5 : 0)) % palettes.length, pal = palettes[(band + seed) % palettes.length];
    stem.setMatrixAt(i, m4.compose(p.set(x, 0.1 + h / 2, z), q.identity(), sc.set(1, h, 1)));
    bloom.setMatrixAt(i, m4.compose(p.set(x, 0.1 + h, z), q.identity(), sc.set(1, 0.6 + r() * 0.4, 1))); bloom.setColorAt(i, col.setHex(pal[r() > 0.5 ? 1 : 0]));
    lf.setMatrixAt(i, m4.compose(p.set(x + 0.03, 0.14 + r() * 0.1, z), q.setFromEuler(new THREE.Euler(r(), r() * 6, 0)), sc.set(1, 0.5, 1)));
  }
  for (const im of [stem, bloom, lf]) { im.castShadow = false; im.receiveShadow = true; g.add(im); }
  return g;
}
// Tiered fountain with animated water: jet, spilling sheets from each tier lip, rippling basins, splash spray.
export function grandFountain() {
  const g = new THREE.Group();
  const stoneM = M(0xd8ccb4, { tex: ['stone', 3, 1], rough: 0.7 });
  const carved = M(0xe0d6c2, { tex: ['marble', 1, 1], rough: 0.5 });
  g.add(mesh(lathe([[0.001, 0], [3.6, 0], [3.7, 0.15], [3.55, 0.25], [3.6, 0.75], [3.75, 0.85], [3.4, 0.9], [3.3, 0.35], [0.001, 0.35]], 48), stoneM, 0, 0, 0));
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.add(mesh(G('box', 0.25, 0.45, 0.12), carved, Math.cos(a) * 3.62, 0.48, Math.sin(a) * 3.62, { ry: -a })); }
  const pedestal = lathe([[0.001, 0], [0.7, 0], [0.55, 0.2], [0.4, 0.5], [0.45, 1.0], [0.32, 1.6], [0.38, 1.8], [0.001, 1.8]], 24);
  g.add(mesh(pedestal, carved, 0, 0.35, 0));
  const tier = (rad, y) => g.add(mesh(lathe([[0.001, 0], [rad * 0.3, -0.25], [rad, -0.05], [rad * 1.04, 0.08], [rad * 0.96, 0.1], [0.001, 0.02]], 36), carved, 0, y, 0));
  tier(1.9, 2.15); g.add(mesh(lathe([[0.001, 0], [0.32, 0], [0.22, 0.4], [0.28, 0.9], [0.18, 1.2], [0.001, 1.2]], 20), carved, 0, 2.2, 0));
  tier(1.05, 3.45); g.add(mesh(lathe([[0.001, 0], [0.18, 0], [0.12, 0.3], [0.16, 0.55], [0.001, 0.6]], 16), carved, 0, 3.5, 0));
  // finial: a small statue-like urn with a pineapple top
  g.add(mesh(G('sphere', 0.16, 16, 12), carved, 0, 4.2, 0, { s: [1, 1.3, 1] }));
  g.add(mesh(G('cone', 0.1, 0.3, 12), carved, 0, 4.5, 0));
  // water
  const waterM = new THREE.MeshPhysicalMaterial({ color: 0x5a9ab0, roughness: 0.05, transmission: 0.4, transparent: true, opacity: 0.85, ...{ normalMap: tex('water', 2, 2).normalMap } });
  const basin = mesh(G('circle', 3.32, 48), waterM, 0, 0.72, 0, { rx: -Math.PI / 2, cast: false }); g.add(basin);
  const pool1 = mesh(G('circle', 1.82, 36), waterM, 0, 2.2, 0, { rx: -Math.PI / 2, cast: false }); g.add(pool1);
  const pool2 = mesh(G('circle', 0.98, 24), waterM, 0, 3.5, 0, { rx: -Math.PI / 2, cast: false }); g.add(pool2);
  // spilling sheets: open cylinders whose texture scrolls downward
  const sheetTex = tex('water', 6, 2).normalMap;
  const sheetM = new THREE.MeshPhysicalMaterial({ color: 0xc8e8f0, roughness: 0.1, transparent: true, opacity: 0.45, normalMap: sheetTex, side: THREE.DoubleSide, depthWrite: false });
  const sheet1 = mesh(new THREE.CylinderGeometry(1.98, 2.05, 1.45, 48, 1, true), sheetM, 0, 1.45, 0, { cast: false }); g.add(sheet1);
  const sheet2 = mesh(new THREE.CylinderGeometry(1.1, 1.16, 1.25, 32, 1, true), sheetM, 0, 2.85, 0, { cast: false }); g.add(sheet2);
  // ripple rings in the basin
  const ringM = new THREE.MeshBasicMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.3, depthWrite: false });
  const rings = []; for (let i = 0; i < 6; i++) { const rg = mesh(G('ring', 0.95, 1.0, 48), ringM.clone(), 0, 0.735, 0, { rx: -Math.PI / 2, cast: false }); g.add(rg); rings.push(rg); }
  const jet = FX_particles({ count: 160, box: [0.12, 1.4, 0.12], center: [0, 4.55, 0], mode: 'rise', color: 0xe8f8ff, size: 0.05, opacity: 0.75, seed: 14, speed: 1.6 });
  g.add(jet);
  const splash = FX_particles({ count: 220, box: [4.2, 0.35, 4.2], center: [0, 0.72, 0], mode: 'rise', color: 0xe8f8ff, size: 0.035, opacity: 0.6, seed: 15, speed: 2.2 });
  g.add(splash);
  g.userData.update = (t) => {
    basin.material.normalMap.offset.set(t * 0.03, t * 0.02);
    sheetTex.offset.y = t * 0.9;
    rings.forEach((rg, i) => { const l = (t * 0.35 + i / rings.length) % 1; const s = 2.0 + l * 1.3; rg.scale.set(s, s, 1); rg.material.opacity = (1 - l) * 0.28; });
    jet.userData.update(t); splash.userData.update(t);
  };
  return g;
}
// Big castle-palace: keep, corner towers with conical roofs and flags, crenellated curtain walls with depth,
// arrow slits, framed mullioned windows, buttresses, gatehouse with portcullis, grand steps, wall banners.
export function grandPalace() {
  const g = new THREE.Group();
  const stoneA = M(0xc0b49c, { tex: ['stone', 12, 6], rough: 0.85 }), stoneB = M(0xa89c86, { tex: ['stone', 6, 3], rough: 0.9 }), stoneC = M(0xd2c6ae, { tex: ['stone', 4, 2], rough: 0.8 });
  const roofM = M(0x3a4a62, { tex: ['slate', 4, 4], rough: 0.55, metal: 0.2 });
  const glassM = WIN.warm, frameM = M(0xe8dcc4, { rough: 0.6 }), dark = M(0x161210, { rough: 0.9 });
  const merlons = (x0, x1, y, z, depth = 1.6, axis = 'x') => {
    const n = Math.round(Math.abs(x1 - x0) / 1.2);
    for (let i = 0; i <= n; i++) { const t = x0 + ((x1 - x0) * i) / n; const p = axis === 'x' ? [t, y + 0.55, z] : [z, y + 0.55, t]; g.add(mesh(G('box', axis === 'x' ? 0.7 : depth * 0.45, 1.1, axis === 'x' ? depth * 0.45 : 0.7), stoneB, ...p)); }
    g.add(mesh(G('box', axis === 'x' ? Math.abs(x1 - x0) + 0.8 : depth, 0.35, axis === 'x' ? depth : Math.abs(x1 - x0) + 0.8), stoneC, ...(axis === 'x' ? [(x0 + x1) / 2, y - 0.1, z] : [z, y - 0.1, (x0 + x1) / 2])));
  };
  const windowAt = (x, y, z, ry = 0, w = 1.4, h = 2.4) => {
    const wg = new THREE.Group(); wg.position.set(x, y, z); wg.rotation.y = ry; g.add(wg);
    wg.add(mesh(G('box', w, h, 0.1), glassM, 0, 0, 0, { cast: false }));
    wg.add(mesh(G('box', w + 0.3, 0.22, 0.35), frameM, 0, -h / 2 - 0.1, 0.12)); wg.add(mesh(G('box', w + 0.3, 0.25, 0.3), frameM, 0, h / 2 + 0.12, 0.1));
    for (const sx of [-1, 1]) wg.add(mesh(G('box', 0.16, h, 0.25), frameM, sx * (w / 2 + 0.07), 0, 0.08));
    wg.add(mesh(G('box', 0.08, h, 0.14), frameM, 0, 0, 0.05)); wg.add(mesh(G('box', w, 0.08, 0.14), frameM, 0, h * 0.18, 0.05));
    wg.add(mesh(G('cone', w * 0.62, 0.6, 4), frameM, 0, h / 2 + 0.55, 0.1, { ry: Math.PI / 4, s: [1, 1, 0.25] }));
  };
  const slit = (x, y, z, ry = 0) => { const s = mesh(G('box', 0.14, 0.9, 0.3), dark, x, y, z, { ry }); g.add(s); g.add(mesh(G('box', 0.5, 0.14, 0.3), dark, x, y, z, { ry })); };
  // keep / main hall block
  const KW = 44, KH = 16, KD = 18;
  g.add(mesh(new THREE.BoxGeometry(KW, KH, KD), stoneA, 0, KH / 2, 0));
  g.add(mesh(G('box', KW + 0.6, 1.2, KD + 0.6), stoneB, 0, 0.6, 0)); // plinth
  g.add(mesh(G('box', KW + 0.4, 0.4, KD + 0.4), stoneC, 0, 6.2, 0)); // string course
  merlons(-KW / 2, KW / 2, KH, KD / 2 - 0.4); merlons(-KW / 2, KW / 2, KH, -KD / 2 + 0.4);
  merlons(-KD / 2, KD / 2, KH, -KW / 2 + 0.4, 1.6, 'z'); merlons(-KD / 2, KD / 2, KH, KW / 2 - 0.4, 1.6, 'z');
  // pitched roof behind the battlements
  const roof = roofSlabs(KW - 3, KD - 3, 5, roofM, 0.25); roof.position.y = KH; g.add(roof);
  for (let i = 0; i < 6; i++) g.add(mesh(G('box', 0.9, 3.5, 0.9), stoneB, -18 + i * 7.2, KH + 3.2, -3));
  // buttresses + windows on the front
  for (let i = 0; i <= 10; i++) { const x = -KW / 2 + 2 + i * ((KW - 4) / 10); if (Math.abs(x) < 6) continue; g.add(mesh(G('box', 0.9, KH - 1, 1.4), stoneB, x, (KH - 1) / 2, KD / 2 + 0.6)); g.add(mesh(G('box', 0.9, 1.4, 1.0), stoneB, x, 0.7, KD / 2 + 1.5, { rx: -0.6 })); }
  for (let i = 0; i < 10; i++) { const x = -KW / 2 + 2 + (i + 0.5) * ((KW - 4) / 10); if (Math.abs(x) < 6) continue; windowAt(x, 3.8, KD / 2 + 0.06); windowAt(x, 9.8, KD / 2 + 0.06, 0, 1.4, 3.0); slit(x, 13.6, KD / 2 + 0.05); }
  // corner towers
  const tower = (x, z, r, h) => {
    g.add(mesh(G('cyl', r, r * 1.12, h, 24), stoneA, x, h / 2, z));
    g.add(mesh(G('cyl', r * 1.18, r * 1.18, 0.6, 24), stoneC, x, h - 0.4, z));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.add(mesh(G('box', 0.75, 1.0, 0.6), stoneB, x + Math.cos(a) * r * 1.12, h + 0.4, z + Math.sin(a) * r * 1.12, { ry: -a })); }
    g.add(mesh(G('cone', r * 1.05, r * 2.6, 24), roofM, x, h + 1.0 + r * 1.3, z));
    g.add(mesh(G('cyl', 0.05, 0.05, 2.4, 6), M(0xc8a040, { metal: 1, rough: 0.35 }), x, h + 1.0 + r * 2.6 + 1.0, z));
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; slit(x + Math.cos(a) * r * 1.02, 4 + k * 4.5, z + Math.sin(a) * r * 1.02, -a + Math.PI / 2); }
    return new THREE.Vector3(x, h + 1.0 + r * 2.6 + 1.6, z);
  };
  const flagTops = [tower(-KW / 2, KD / 2, 3.6, 24), tower(KW / 2, KD / 2, 3.6, 24), tower(-KW / 2, -KD / 2, 3.6, 24), tower(KW / 2, -KD / 2, 3.6, 24), tower(0, -KD / 2 + 2, 4.6, 32)];
  // gatehouse with twin drum towers, arch, portcullis, grand steps
  const GZ = KD / 2 + 2.2;
  g.add(mesh(G('box', 10, 14, 5), stoneA, 0, 7, GZ - 0.6));
  merlons(-5, 5, 14, GZ + 1.6);
  for (const sx of [-1, 1]) { g.add(mesh(G('cyl', 2.2, 2.4, 17, 20), stoneA, sx * 5.4, 8.5, GZ + 0.4)); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.add(mesh(G('box', 0.6, 0.9, 0.5), stoneB, sx * 5.4 + Math.cos(a) * 2.45, 17.4, GZ + 0.4 + Math.sin(a) * 2.45, { ry: -a })); } g.add(mesh(G('cone', 2.6, 4.6, 20), roofM, sx * 5.4, 20.2, GZ + 0.4)); slit(sx * 5.4, 6, GZ + 2.6); slit(sx * 5.4, 11, GZ + 2.6); }
  g.add(mesh(G('box', 4.6, 6.2, 0.4), dark, 0, 3.4, GZ + 1.95));
  g.add(mesh(G('cyl', 2.3, 2.3, 0.4, 24, 1, false, 0, Math.PI), dark, 0, 6.5, GZ + 1.95, { rx: Math.PI / 2, rz: Math.PI / 2 }));
  const arch = new THREE.TorusGeometry(2.55, 0.32, 8, 24, Math.PI); g.add(mesh(arch, stoneC, 0, 6.5, GZ + 2.05));
  for (const sx of [-1, 1]) g.add(mesh(G('box', 0.6, 6.5, 0.6), stoneC, sx * 2.55, 3.25, GZ + 2.05));
  const iron = M(0x1e1e1e, { metal: 0.8, rough: 0.5 });
  const portcullis = new THREE.Group(); portcullis.position.set(0, 4.6, GZ + 2.1); g.add(portcullis);
  for (let i = -4; i <= 4; i++) portcullis.add(mesh(G('box', 0.08, 4.0, 0.08), iron, i * 0.5, 0, 0));
  for (let j = -3; j <= 3; j++) portcullis.add(mesh(G('box', 4.4, 0.08, 0.08), iron, 0, j * 0.55, 0));
  for (let i = -4; i <= 4; i++) portcullis.add(mesh(G('cone', 0.06, 0.25, 4), iron, i * 0.5, -2.1, 0, { rx: Math.PI }));
  for (let i = 0; i < 6; i++) g.add(mesh(G('box', 13 - i * 0.8, 0.3, 1.0), stoneC, 0, 0.15 + i * 0.3, GZ + 2.6 + (5 - i) * 0.9));
  // banners hanging from the battlements
  for (const x of [-16, -9, 9, 16]) { const b = banner(x % 2 ? 0x8a1424 : 0x1a3a8a, 1.6, 5); b.position.set(x, 15.4, KD / 2 + 1.35); g.add(b); }
  const out = bake(g);
  out.userData.flagTops = flagTops;
  out.userData.gateZ = GZ;
  return out;
}

// Laced leather work boot: toe box, welted sole with stitching, stacked heel, shaft with pull tab,
// eyelets with criss-cross laces, toe-cap seam and ankle creases.
export function leatherBoot(color = 0x5a3a22) {
  const g = new THREE.Group();
  const lm = new THREE.MeshPhysicalMaterial({ ...tex('leather', 2, 2), color, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.4 });
  lm.normalScale = new THREE.Vector2(1.3, 1.3);
  const dark = new THREE.MeshPhysicalMaterial({ ...tex('leather', 2, 2), color: 0x2a1a0e, roughness: 0.6 });
  const stitch = M(0xd8c8a0, { rough: 0.9 }), metal = M(0x8a7a5a, { metal: 1, rough: 0.35 });
  // sole: footprint outline extruded, with a slightly wider welt
  const outline = (s) => { const sh = new THREE.Shape(); const pts = []; for (let i = 0; i <= 32; i++) { const a = (i / 32) * Math.PI * 2; const z = Math.sin(a) * 0.15; const w = (z > 0 ? 0.055 + 0.01 * Math.cos(z * 12) : 0.05) * s; pts.push(new THREE.Vector2(Math.cos(a) * w, z * s)); } sh.setFromPoints(pts); return sh; };
  const soleG = new THREE.ExtrudeGeometry(outline(1.06), { depth: 0.022, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }); soleG.rotateX(Math.PI / 2);
  g.add(mesh(soleG, dark, 0, 0.026, 0.04));
  const weltG = new THREE.ExtrudeGeometry(outline(1.1), { depth: 0.008, bevelEnabled: false }); weltG.rotateX(Math.PI / 2);
  g.add(mesh(weltG, M(0x3a2414, { rough: 0.6 }), 0, 0.036, 0.04));
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; const z = Math.sin(a) * 0.15; const w = (z > 0 ? 0.055 + 0.01 * Math.cos(z * 12) : 0.05) * 1.08; g.add(mesh(G('box', 0.006, 0.003, 0.006), stitch, Math.cos(a) * w, 0.038, z * 1.08 + 0.04, { cast: false })); }
  g.add(mesh(G('box', 0.085, 0.04, 0.07), dark, 0, 0.02, -0.075)); // stacked heel
  for (let k = 0; k < 3; k++) g.add(mesh(G('box', 0.087, 0.002, 0.072), M(0x4a3020), 0, 0.008 + k * 0.012, -0.075, { cast: false }));
  // foot upper with toe box
  g.add(mesh(G('sphere', 0.07, 24, 16), lm, 0, 0.085, 0.1, { s: [0.85, 0.62, 1.15] }));
  g.add(mesh(G('cap', 0.058, 0.12, 8, 16), lm, 0, 0.09, 0.02, { rx: Math.PI / 2, s: [0.95, 0.85, 1] }));
  g.add(mesh(G('torus', 0.056, 0.0035, 4, 24, Math.PI), stitch, 0, 0.1, 0.12, { rx: -Math.PI / 2 - 0.3, cast: false })); // toe-cap seam
  // shaft
  g.add(mesh(lathe([[0.062, 0.07], [0.06, 0.15], [0.058, 0.25], [0.064, 0.36], [0.067, 0.38]], 24), lm, 0, 0, -0.02, { s: [1, 1, 1.12] }));
  g.add(mesh(G('torus', 0.066, 0.008, 6, 24), dark, 0, 0.38, -0.02, { rx: Math.PI / 2, s: [1, 1.12, 1] }));
  g.add(mesh(G('box', 0.03, 0.06, 0.008), dark, 0, 0.4, -0.095, { rx: 0.1 })); // pull tab
  for (const y of [0.17, 0.2]) g.add(mesh(G('torus', 0.061, 0.003, 4, 24), dark, 0, y, -0.02, { rx: Math.PI / 2, s: [1, 1.12, 1], cast: false })); // ankle creases
  // tongue + eyelets + laces
  g.add(mesh(G('box', 0.045, 0.24, 0.01), lm, 0, 0.24, 0.05, { rx: -0.08 }));
  for (let i = 0; i < 6; i++) {
    const y = 0.13 + i * 0.042, z = 0.052 - i * 0.002;
    for (const sx of [-1, 1]) g.add(mesh(G('torus', 0.006, 0.0025, 4, 8), metal, sx * 0.03, y, z, { ry: Math.PI / 2, cast: false }));
    if (i < 5) for (const sx of [-1, 1]) g.add(mesh(G('cyl', 0.0025, 0.0025, 0.075, 4), M(0x1a1410, { rough: 0.8 }), 0, y + 0.021, z + 0.004, { rz: sx * 0.95, cast: false }));
  }
  g.add(mesh(G('torus', 0.02, 0.003, 4, 10), M(0x1a1410), 0.02, 0.38, 0.05, { rz: 0.5, cast: false })); // bow loop
  g.add(mesh(G('torus', 0.02, 0.003, 4, 10), M(0x1a1410), -0.02, 0.38, 0.05, { rz: -0.5, cast: false }));
  return g;
}
