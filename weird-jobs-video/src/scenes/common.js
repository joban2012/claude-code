// Shared scene-building kit: base scene, lights, shots, environments, crowds.
import * as THREE from 'three';
import { M, G, mesh, grp, at, bake } from '../mat.js';
import { tex } from '../textures.js';
import { rng, clamp, ss, ease, camPath, shake, lerp } from '../util.js';
import * as P from '../props.js';
import * as FX from '../fx.js';
import { makeCharacter, rest, walk, walkDist, idle, setFace, setGrip, reachArm, plantFeet } from '../characters.js';

export function base(ctx, o = {}) {
  const scene = new THREE.Scene();
  scene.environment = ctx.envTex;
  scene.environmentIntensity = o.env ?? 0.35;
  if (o.fog) scene.fog = new THREE.FogExp2(o.fog, o.fogDensity ?? 0.012);
  scene.background = new THREE.Color(o.bg ?? o.fog ?? 0x000000);
  const camera = new THREE.PerspectiveCamera(o.fov ?? 35, 16 / 9, 0.05, 2500);
  const ups = [];
  const add = (obj) => { scene.add(obj); return obj; };
  const reg = (obj) => { if (obj.userData.update) ups.push(obj); return obj; };
  const tick = (t) => { for (const u of ups) u.userData.update(t); };
  return { scene, camera, add, reg, ups, tick };
}

export function sun(scene, o = {}) {
  const l = new THREE.DirectionalLight(o.color ?? 0xfff0d8, o.intensity ?? 3);
  l.castShadow = o.shadow !== false;
  l.shadow.mapSize.set(o.map ?? 2048, o.map ?? 2048);
  const s = o.size ?? 30;
  Object.assign(l.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: o.far ?? 300 });
  l.shadow.bias = o.bias ?? -0.0004; l.shadow.normalBias = o.normalBias ?? 0.03;
  l.shadow.radius = 3;
  const dir = new THREE.Vector3(...(o.dir ?? [1, 1.5, 0.8])).normalize();
  l.userData.dir = dir; l.userData.dist = o.dist ?? 120;
  scene.add(l); scene.add(l.target);
  l.userData.focus = (p, size) => {
    l.target.position.copy(p); l.position.copy(p).addScaledVector(dir, l.userData.dist);
    if (size) { const c = l.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.updateProjectionMatrix(); }
  };
  l.userData.focus(new THREE.Vector3(0, 0, 0));
  return l;
}
export function hemi(scene, sky = 0xbcd4ff, ground = 0x5a4a3a, i = 1) { const h = new THREE.HemisphereLight(sky, ground, i); scene.add(h); return h; }

// Shot list: [{a, b, cam:(u, s, lt)=>{pos, look, fov?}, ease?}]
export function runShots(shots, lt, camera) {
  let sh = shots[shots.length - 1];
  for (const s of shots) if (lt >= s.a && lt < s.b) { sh = s; break; }
  const u = clamp((lt - sh.a) / (sh.b - sh.a));
  const e = (sh.ease ?? ease.inOut)(u);
  const c = sh.cam(e, lt - sh.a, lt, u);
  camera.position.copy(c.pos);
  if (c.shake) camera.position.add(shake(lt, c.shake));
  camera.lookAt(c.look);
  if (c.roll) camera.rotateZ(c.roll);
  const fov = c.fov ?? sh.fov ?? 35;
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  return { shot: sh, u, s: lt - sh.a, idx: shots.indexOf(sh) };
}
export const path = (pos, look, fov) => { const p = camPath(pos, look); return (u) => ({ ...p(u), fov }); };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function ground(w, d, name, rep, color = 0xffffff, o = {}) {
  const g = new THREE.PlaneGeometry(w, d, o.seg ?? 1, o.seg ?? 1);
  if (o.hills) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, o.hills(x, -y)); }
    g.computeVertexNormals();
  }
  const m = mesh(g, M(color, { tex: [name, rep, rep * d / w], rough: o.rough ?? 0.95, normalScale: o.ns }), 0, o.y ?? 0, 0, { rx: -Math.PI / 2, cast: false });
  return m;
}

// ---------- Characters in bulk ----------
const CLOTH = [0x7a3a2a, 0x3a5a3a, 0x2a3a5a, 0x6a5a3a, 0x5a2a4a, 0x8a6a3a, 0x3a3a3a, 0x7a6a5a, 0x2a4a4a, 0x8a4a2a];
export function townsfolk(seed, era = 'tudor') {
  const r = rng(seed);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const woman = r() > 0.5;
  const o = {
    skin: pick(['fair', 'rosy', 'tan', 'pale', 'brown']), shirt: pick(CLOTH), pants: pick([0x3a2a1a, 0x4a4a4a, 0x2a2a3a, 0x5a4a3a]),
    hair: pick([0x2a1a10, 0x5a3a20, 0x8a6a3a, 0x1a1410, 0xa0a0a0, 0x9a4a20]), build: 0.9 + r() * 0.25, height: 0.92 + r() * 0.14,
    belly: r() > 0.7 ? 0.04 : 0,
  };
  if (era === 'victorian') {
    if (woman) Object.assign(o, { robe: pick([0x3a2a4a, 0x2a3a4a, 0x5a2a2a, 0x3a4a3a, 0x6a5a4a]), hat: 'bonnet', hatColor: pick([0x2a2a2a, 0x6a4a3a, 0xe8e0d0]), shawl: pick([0x6a3a3a, 0x3a3a5a, 0x8a7a5a]), hairStyle: 'bun' });
    else Object.assign(o, { coat: pick([0x2a2a2a, 0x3a3a4a, 0x4a3a2a, 0x2a3a2a]), coatLen: 0.4 + r() * 0.2, hat: pick(['top', 'cap', 'cap']), hatColor: pick([0x1a1a1a, 0x3a3a3a, 0x4a3a2a]), scarf: r() > 0.6 ? pick([0x8a2a2a, 0x2a4a6a]) : undefined, mustache: r() > 0.5 });
  } else {
    if (woman) Object.assign(o, { robe: pick([0x7a3a2a, 0x3a5a3a, 0x6a5a3a, 0x5a2a4a, 0x8a7a5a]), hat: 'bonnet', hatColor: 0xf0ead8, apron: r() > 0.5 ? 0xe8e0c8 : undefined, hairStyle: 'bun' });
    else Object.assign(o, { hat: pick(['coif', 'beanie', 'cap', undefined]), hatColor: pick(CLOTH), beard: pick([undefined, 'stubble', 'full']), hose: pick([0x3a2a1a, 0x5a3a2a, 0x2a3a2a]) });
  }
  const c = makeCharacter(o);
  rest(c);
  return c;
}

// A walker following a polyline path back and forth; update(t)
// Stadium-shaped loop: out along one lane, back along a parallel lane. axis 'x' or 'z'.
function stadium(a0, a1, l1, l2, axis) {
  const r = Math.abs(l2 - l1) / 2, mid = (l1 + l2) / 2, sgn = Math.sign(l2 - l1) || 1, pts = [];
  const P = (u, v) => (axis === 'x' ? new THREE.Vector3(u, 0, v) : new THREE.Vector3(v, 0, u));
  const N = 24;
  for (let i = 0; i <= N; i++) pts.push(P(lerp(a0 + r, a1 - r, i / N), l1));
  for (let i = 1; i < 12; i++) { const a = (i / 12) * Math.PI; pts.push(P(a1 - r + Math.sin(a) * r, mid - sgn * Math.cos(a) * r)); }
  for (let i = 0; i <= N; i++) pts.push(P(lerp(a1 - r, a0 + r, i / N), l2));
  for (let i = 1; i < 12; i++) { const a = (i / 12) * Math.PI; pts.push(P(a0 + r - Math.sin(a) * r, mid + sgn * Math.cos(a) * r)); }
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal');
}
// A walker on a closed curve; feet planted from the distance travelled (no sliding).
export function walker(rig, pts, speed = 1.1, phase0 = 0) {
  const curve = pts instanceof THREE.Curve ? pts : new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true, 'centripetal', 0.3);
  const L = curve.getLength();
  rig.root.userData.update = (t) => {
    const dist = t * speed + phase0 * L;
    const u = (dist / L) % 1;
    const p = curve.getPointAt(u), q = curve.getPointAt((u + 0.003) % 1);
    rig.root.position.copy(p);
    rig.root.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
    rest(rig); walkDist(rig, dist, 0.9);
  };
  return rig.root;
}
// Collision-free crowd: each loop holds n walkers at one shared speed, evenly spaced; loops never overlap.
// loops: [{a0, a1, l1, l2, axis}] with lanes at least ~0.9 m from any other loop's lanes.
export function crowdLoops(add, reg, loops, { perLoop = 3, era = 'tudor', seed = 1, speed = 1.05 } = {}) {
  const out = [];
  loops.forEach((lp, li) => {
    const curve = stadium(lp.a0, lp.a1, lp.l1, lp.l2, lp.axis ?? 'x');
    const sp = speed * (0.92 + ((li * 37) % 10) / 60);
    const n = lp.n ?? perLoop;
    for (let k = 0; k < n; k++) { const tf = townsfolk(seed + li * 17 + k, era); reg(add(walker(tf, curve, sp, k / n + li * 0.13))); out.push(tf); }
  });
  return out;
}
export function stander(rig, p, ry, act) {
  at(rig.root, ...p, ry);
  rig.root.userData.update = (t) => { rest(rig); if (act) act(rig, t); idle(rig, t + p[0]); };
  return rig.root;
}

// ---------- Environments ----------
// Medieval town: returns {group, chimneys, houses, castle}
export function medievalTown(seed = 1, o = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const R = o.radius ?? 70;
  g.add(surround({ seed: seed + 3, inner: R + 12, avoid: (x, z) => Math.hypot(x - 40, z + 110) < 70 || (z > R + 14 && z < R + 46), ...(o.surround || {}) }));
  // streets
  const streets = new THREE.Group();
  streets.add(mesh(G('plane', 12.4, R * 2.2), M(0xffffff, { tex: ['cobble', 4.5, 4.5 * 2.2 * R / 12.4], rough: 0.8 }), 0, 0.02, 0, { rx: -Math.PI / 2, cast: false }));
  streets.add(mesh(G('plane', R * 2.2, 12.4), M(0xffffff, { tex: ['cobble', 4.5 * 2.2 * R / 12.4, 4.5], rough: 0.8 }), 0, 0.03, 4, { rx: -Math.PI / 2, cast: false }));
  streets.add(mesh(G('circle', 14, 40), M(0xffffff, { tex: ['cobble', 5, 5], rough: 0.8 }), 0, 0.04, 4, { rx: -Math.PI / 2, cast: false }));
  g.add(streets);
  const houses = [], chimneys = [];
  const place = (x, z, ry, s) => {
    const h = P.tudorHouse({ seed: Math.floor(r() * 1e6), roof: r() > 0.7 ? 'thatch' : 'tile', floors: r() > 0.35 ? 2 : 1, w: 4 + r() * 2, d: 4.5 });
    h.position.set(x, 0, z); h.rotation.y = ry; g.add(h); houses.push(h);
    const c = h.userData.chimney.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(h.position); chimneys.push(c);
  };
  // along main street (z axis)
  for (let z = -R; z < R; z += 6.5) {
    if (Math.abs(z - 4) < 12) continue;
    place(-8.5, z, Math.PI / 2, 1); place(8.5, z + 2, -Math.PI / 2, 1);
  }
  for (let x = -R; x < R; x += 6.5) {
    if (Math.abs(x) < 14) continue;
    place(x, -4.5, 0, 1); place(x + 2, 12.5, Math.PI, 1);
  }
  // second rows
  for (let i = 0; i < (o.extra ?? 40); i++) {
    const a = r() * Math.PI * 2, d = 22 + r() * (R - 20);
    const x = Math.cos(a) * d, z = Math.sin(a) * d + 4;
    if (Math.abs(x) < 14 || Math.abs(z - 4) < 12) continue;
    place(x, z, Math.round(r() * 4) * Math.PI / 2, 1);
  }
  // fill the lawns between houses: bushes, trees, hay, woodpiles, fences, gardens
  const housePts = houses.map((h) => h.position);
  const free = (x, z, rad) => Math.abs(x) > 6.8 && Math.abs(z - 4) > 6.8 && Math.hypot(x, z - 4) > 15 && housePts.every((p) => Math.hypot(p.x - x, p.z - z) > rad) && Math.hypot(x, z - 4) < R + 4;
  const bushM = M(0x557a38, { rough: 0.95 }), hayM = M(0xd8b860, { tex: ['thatch', 1, 1], rough: 1 }), logM = M(0x6a4a2e, { rough: 0.9 });
  const fill = new THREE.Group();
  for (let i = 0, placed = 0; i < 2000 && placed < (o.fill ?? 220); i++) {
    const x = (r() - 0.5) * 2 * R, z = (r() - 0.5) * 2 * R + 4;
    if (!free(x, z, 4.2)) continue;
    placed++;
    const k = r();
    if (k < 0.38) { for (let b = 0; b < 3; b++) fill.add(mesh(G('ico', 0.5 + r() * 0.4, 1), bushM, x + (r() - 0.5), 0.35, z + (r() - 0.5), { s: [1, 0.75, 1] })); }
    else if (k < 0.55) { const t = P.tree(Math.floor(r() * 1e5), 0.6 + r() * 0.4); t.position.set(x, 0, z); g.add(t); }
    else if (k < 0.65) fill.add(mesh(G('cyl', 0.7, 0.8, 1.1, 14), hayM, x, 0.55, z));
    else if (k < 0.75) { for (let l = 0; l < 6; l++) fill.add(mesh(G('cyl', 0.12, 0.12, 1.4, 8), logM, x + (l % 3) * 0.25, 0.12 + Math.floor(l / 3) * 0.22, z, { rx: Math.PI / 2 })); }
    else if (k < 0.87) { const f = P.fence(4); f.position.set(x, 0, z); f.rotation.y = Math.floor(r() * 4) * Math.PI / 2; g.add(f); }
    else { const soil = mesh(G('box', 3, 0.12, 2), M(0x5a4030, { tex: ['soil', 1, 1] }), x, 0.06, z); fill.add(soil); for (let c = 0; c < 6; c++) { const cb = P.cabbage(); cb.position.set(x - 1.1 + (c % 3) * 1.1, 0.1, z - 0.5 + Math.floor(c / 3)); cb.scale.setScalar(0.8); g.add(cb); } }
  }
  g.add(bake(fill));
  const ch = P.church(); ch.position.set(-26, 0, 26); ch.rotation.y = 0.2; g.add(ch);
  // hill with castle
  const hill = mesh(new THREE.SphereGeometry(40, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M(0x9ab080, { tex: ['grass', 12, 12] }), 40, -22, -110, { s: [1.6, 0.9, 1.2], cast: false });
  g.add(hill);
  const cs = P.castle(); cs.position.set(40, 13.5, -110); cs.rotation.y = -0.3; g.add(cs);
  // town wall ring
  const wallM = M(0x9a9488, { tex: ['stone', 30, 1] });
  const wall = mesh(new THREE.CylinderGeometry(R + 8, R + 8, 5, 64, 1, true), wallM, 0, 2.5, 4, { cast: true });
  wall.material = M(0x9a9488, { tex: ['stone', 40, 1], side: THREE.DoubleSide });
  g.add(wall);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const tw = mesh(G('cyl', 2.2, 2.4, 8, 12), wallM, Math.cos(a) * (R + 8), 4, Math.sin(a) * (R + 8) + 4); g.add(tw); g.add(mesh(G('cone', 2.7, 3.5, 12), M(0x8a4a38, { tex: ['rooftile', 2, 1] }), Math.cos(a) * (R + 8), 9.7, Math.sin(a) * (R + 8) + 4)); }
  // river
  const river = FX.water(2400, 16, { color: 0x30586a, rep: 300, rep2: 2 });
  river.position.set(0, -0.3, R + 30); g.add(river);
  g.add(mesh(G('plane', 2400, 22), M(0x5a6a40, { tex: ['dirt', 240, 2] }), 0, -0.5, R + 30, { rx: -Math.PI / 2, cast: false }));
  // trees outside
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2, d = R + 16 + r() * 90;
    const t = P.tree(Math.floor(r() * 1e5), 1 + r() * 0.8, r() > 0.75 ? 'pine' : 'round');
    t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); g.add(t);
  }
  // market stalls in square
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; const s = P.stall([0xc02a2a, 0x2a5aa0, 0xd8a030, 0x3a8a4a][i % 4], i + 3); s.position.set(Math.cos(a) * 9, 0, Math.sin(a) * 9 + 4); s.rotation.y = -a - Math.PI / 2; g.add(s); }
  const well = grp(mesh(G('cyl', 1.1, 1.2, 0.9, 20), M(0x8a8478, { tex: ['stone', 2, 0.5] }), 0, 0.45, 0), mesh(G('cyl', 0.95, 0.95, 0.05, 20), M(0x223038, { rough: 0.1 }), 0, 0.8, 0));
  well.position.set(0, 0, 4); g.add(well);
  for (let i = 0; i < 8; i++) { const b = P.barrel(1); b.position.set(-6.0 + r() * 0.5, 0, -22 - i * 6 + r()); g.add(b); }
  return { group: g, houses, chimneys, castle: cs, church: ch };
}

// Victorian street along x. Returns {group, lamps, chimneys, clockTower, factory}
export function victorianStreet(seed = 2, o = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const L = o.len ?? 90;
  g.add(mesh(G('plane', L * 2, 8), M(0xffffff, { tex: ['cobble', L / 2.5, 3], rough: 0.5 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false }));
  for (const s of [-1, 1]) {
    g.add(mesh(G('box', L * 2, 0.22, 3), M(0x8a8680, { tex: ['stone', L / 2, 1.5] }), 0, 0.11, s * 5.5));
    g.add(mesh(G('box', L * 2, 0.25, 0.25), M(0x6a6660, { tex: ['stone', L / 2, 0.2] }), 0, 0.12, s * 4.0));
  }
  g.add(citySurround({ seed: seed + 1, avoid: (x, z) => Math.abs(z) < 26 && Math.abs(x) < L + 14 || Math.hypot(x + 10, z + 34) < 18 || Math.hypot(x - 30, z - 38) < 18, ...(o.surround || {}) }));
  const lamps = [], chimneys = [], houses = [];
  for (const s of [-1, 1]) {
    let x = -L;
    while (x < L) {
      const w = 4.5 + r() * 1.5;
      const h = P.victorianHouse({ w, floors: r() > 0.3 ? 3 : 2, seed: Math.floor(r() * 1e6) });
      h.position.set(x + w / 2, 0, s * 10); h.rotation.y = s > 0 ? Math.PI : 0;
      g.add(h); houses.push(h);
      const c = h.userData.chimney.clone(); if (s > 0) c.set(-c.x, c.y, -c.z); chimneys.push(c.add(h.position));
      x += w;
    }
    for (let lx = -L + 6; lx < L; lx += 14) { const lp = P.gasLamp(true); lp.position.set(lx + (s > 0 ? 7 : 0), 0.22, s * 4.4); g.add(lp); lamps.push(lp); }
  }
  // railings
  const rail = M(0x16191a, { metal: 0.6, rough: 0.5 });
  const rg = new THREE.Group();
  for (const s of [-1, 1]) {
    rg.add(mesh(G('box', L * 2, 0.04, 0.04), rail, 0, 1.0, s * 6.9));
    for (let x = -L; x < L; x += 0.25) rg.add(mesh(G('cyl', 0.012, 0.012, 0.9, 4), rail, x, 0.67, s * 6.9, { cast: false }));
  }
  g.add(bake(rg, { cast: false }));
  const ct = P.clockTower(20); ct.position.set(L + 6, 0, 0); g.add(ct);
  const fac = P.factory(); fac.position.set(-10, 0, -34); g.add(fac);
  const fac2 = P.factory(); fac2.position.set(30, 0, 38); fac2.rotation.y = Math.PI; g.add(fac2);
  // misc props
  for (let i = 0; i < 10; i++) { const p = r() > 0.5 ? P.barrel(0.8) : P.crate(0.8); p.position.set(-L + r() * L * 2, 0.22, (r() > 0.5 ? 1 : -1) * 6.3); p.rotation.y = r() * 3; g.add(p); }
  return { group: g, lamps, chimneys, clockTower: ct, factories: [fac, fac2], houses };
}

// Interior room box: floor, 3 walls (front open), ceiling with beams.
export function room(w, d, h, o = {}) {
  const g = new THREE.Group();
  g.add(mesh(G('plane', w, d), M(o.floorColor ?? 0xffffff, { tex: [o.floor ?? 'planks', w / 2, d / 2], rough: 0.7 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false }));
  const wallM = M(o.wallColor ?? 0xffffff, { tex: [o.wall ?? 'plaster', w / 3, h / 3] });
  const sideM = M(o.wallColor ?? 0xffffff, { tex: [o.wall ?? 'plaster', d / 3, h / 3] });
  g.add(mesh(G('plane', w, h), wallM, 0, h / 2, -d / 2, { cast: false }));
  g.add(mesh(G('plane', d, h), sideM, -w / 2, h / 2, 0, { ry: Math.PI / 2, cast: false }));
  g.add(mesh(G('plane', d, h), sideM, w / 2, h / 2, 0, { ry: -Math.PI / 2, cast: false }));
  if (o.ceiling !== false) {
    g.add(mesh(G('plane', w, d), M(0x5a4030, { tex: ['planks', w / 2, d / 2] }), 0, h, 0, { rx: Math.PI / 2, cast: false }));
    for (let x = -w / 2 + 1; x < w / 2; x += 1.6) g.add(mesh(G('box', 0.25, 0.3, d), M(0x3a2618, { tex: ['planks', 0.2, d / 2] }), x, h - 0.15, 0));
  }
  if (o.timber) for (let x = -w / 2; x <= w / 2; x += w / 4) g.add(mesh(G('box', 0.22, h, 0.12), M(0x3a2618), x, h / 2, -d / 2 + 0.06));
  return g;
}

export { P, FX, M, G, mesh, grp, at, bake, makeCharacter, rest, walk, walkDist, idle, setFace, setGrip, reachArm, plantFeet, rng, clamp, ss, ease, lerp, tex };

// ---------- World surround: no visible map edge ----------
// Huge ground disc + rolling hill ring + mountain ring + instanced forest.
// Pair with fog whose color matches the sky's horizon so distance melts into sky.
import { fbm2 } from '../util.js';
export function surround(o = {}) {
  const g = new THREE.Group();
  const r = rng(o.seed ?? 5);
  const inner = o.inner ?? 90;          // keep this radius clear (the playable area)
  const grassC = o.grass ?? 0x9aa886;
  // ground disc to the horizon
  g.add(mesh(new THREE.CircleGeometry(3000, 96), M(grassC, { tex: ['grass', 400, 400], rough: 0.95 }), 0, o.y ?? -0.06, 0, { rx: -Math.PI / 2, cast: false }));
  // rolling hills ring
  const hillsGeo = new THREE.RingGeometry(inner + 30, 900, 160, 40);
  const hp = hillsGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i), y = hp.getY(i), d = Math.hypot(x, y);
    const k = THREE.MathUtils.smoothstep(d, inner + 30, inner + 140);
    hp.setZ(i, (fbm2(x * 0.012 + 3, y * 0.012, 4) * 34 + fbm2(x * 0.04, y * 0.04, 3) * 6) * k * (o.hillScale ?? 1) * (0.6 + Math.min(1, d / 500)));
  }
  hillsGeo.computeVertexNormals();
  g.add(mesh(hillsGeo, M(o.hillColor ?? 0x8a9c74, { tex: ['grass', 120, 120], rough: 1 }), 0, -1, 0, { rx: -Math.PI / 2, cast: false }));
  // mountain ring far away (soft blue, fog finishes it)
  if (o.mountains !== false) {
    const mg = new THREE.CylinderGeometry(1300, 1300, 1, 220, 18, true);
    const mp = mg.attributes.position;
    for (let i = 0; i < mp.count; i++) {
      const x = mp.getX(i), z = mp.getZ(i), a = Math.atan2(z, x), v = mp.getY(i) + 0.5;
      const h = (0.35 + fbm2(Math.cos(a) * 6 + 10, Math.sin(a) * 6, 5)) * (o.mountainH ?? 260);
      const s = 1 - v * 0.25;
      mp.setXYZ(i, x * s, v * h, z * s);
    }
    mg.computeVertexNormals();
    const mm = mesh(mg, M(o.mountainColor ?? 0x7a8aa0, { rough: 1, side: THREE.DoubleSide }), 0, -5, 0, { cast: false, receive: false });
    g.add(mm);
  }
  // instanced forest ring
  const n = o.trees ?? 3200;
  const trunk = new THREE.InstancedMesh(G('cyl', 0.15, 0.3, 3, 6), M(0x5a4030, { rough: 1 }), n);
  const crown = new THREE.InstancedMesh(G('ico', 1.6, 1), M(o.leaf ?? 0x4f7a32, { rough: 0.95 }), n);
  const pine = new THREE.InstancedMesh(G('cone', 1.5, 5, 7), M(0x2f5a34, { rough: 0.95 }), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  const col = new THREE.Color();
  let ip = 0, ic = 0;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = inner + 12 + Math.pow(r(), 1.6) * (o.forestDepth ?? 380);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (o.avoid && o.avoid(x, z)) continue;
    const k = THREE.MathUtils.smoothstep(d, inner + 30, inner + 140);
    const y = (fbm2(x * 0.012 + 3, z * -0.012, 4) * 34 + fbm2(x * 0.04, -z * 0.04, 3) * 6) * k * (o.hillScale ?? 1) * (0.6 + Math.min(1, d / 500)) - 1.2;
    const s = 0.8 + r() * 1.2;
    trunk.setMatrixAt(i, m4.compose(p.set(x, y + 1.5 * s, z), q.identity(), sc.set(s, s, s)));
    if (r() > 0.4) { crown.setMatrixAt(ic, m4.compose(p.set(x, y + 3.6 * s, z), q.setFromEuler(new THREE.Euler(r(), r() * 6, 0)), sc.set(s * (0.9 + r() * 0.4), s * (0.8 + r() * 0.3), s))); crown.setColorAt(ic, col.setHSL(0.24 + r() * 0.06, 0.4, 0.32 + r() * 0.1)); ic++; }
    else { pine.setMatrixAt(ip, m4.compose(p.set(x, y + 4 * s, z), q.identity(), sc.set(s, s, s))); ip++; }
  }
  crown.count = ic; pine.count = ip;
  for (const im of [trunk, crown, pine]) { im.castShadow = false; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; g.add(im); }
  return g;
}

// Distant city blocks surrounding a street scene (rooftops to the horizon).
export function citySurround(o = {}) {
  const g = new THREE.Group();
  const r = rng(o.seed ?? 9);
  const n = o.count ?? 900;
  const box = new THREE.InstancedMesh(G('box', 1, 1, 1), M(o.color ?? 0x7a5048, { tex: ['brick', 2, 2], rough: 0.95 }), n);
  const roof = new THREE.InstancedMesh(G('cone', 0.75, 0.5, 4), M(0x3a3a44, { rough: 0.7 }), n);
  const chim = new THREE.InstancedMesh(G('cyl', 0.5, 0.6, 1, 6), M(0x5a3428, { rough: 1 }), n);
  const winI = new THREE.InstancedMesh(G('box', 1, 1, 1), o.winMat ?? P.WIN.cool, n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  let k = 0;
  for (let i = 0; i < n * 3 && k < n; i++) {
    const x = (r() - 0.5) * (o.spread ?? 700), z = (r() - 0.5) * (o.spread ?? 700);
    if (o.avoid && o.avoid(x, z)) continue;
    const w = 6 + r() * 10, d = 6 + r() * 10, h = 7 + r() * 12;
    box.setMatrixAt(k, m4.compose(p.set(x, h / 2, z), q.identity(), sc.set(w, h, d)));
    box.setColorAt(k, col.setHSL(0.02 + r() * 0.05, 0.25 + r() * 0.2, 0.35 + r() * 0.15));
    roof.setMatrixAt(k, m4.compose(p.set(x, h + 1.4, z), q.setFromEuler(new THREE.Euler(0, Math.PI / 4, 0)), sc.set(w * 1.35, 5.5, d * 1.35)));
    chim.setMatrixAt(k, m4.compose(p.set(x + w * 0.3, h + 2.5, z), q.identity(), sc.set(1, 4, 1)));
    winI.setMatrixAt(k, m4.compose(p.set(x, h * 0.55, z), q.identity(), sc.set(w + 0.05, h * 0.08, d + 0.05)));
    k++;
  }
  for (const im of [box, roof, chim, winI]) { im.count = k; im.castShadow = false; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; g.add(im); }
  g.add(mesh(new THREE.CircleGeometry(3000, 64), M(o.ground ?? 0x5a564e, { tex: ['cobble', 300, 300] }), 0, -0.08, 0, { rx: -Math.PI / 2, cast: false }));
  return g;
}
