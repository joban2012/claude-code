// SCENE 1 — INTRODUCTION (0:00–0:50)
// Revision 1: collision-free crowd lanes, a dressed street around the hero, and the seven "glimpses"
// staged in real streets/rooms that recede into the distance (no flat backdrop wall).
import * as THREE from 'three';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { base, sun, hemi, runShots, path, V, medievalTown, townsfolk, crowdLoops, ground, P, FX, M, G, mesh, grp, at, rest, walk, walkDist, idle, setFace, setGrip, reachArm, rng, clamp, ss, ease, lerp } from './common.js';
import * as C from './cast.js';
import { fonts } from './fonts.js';
import { flap, makeBird, lookAtWorld, makePigeon, pigeonAct } from '../characters.js';

export function intro(ctx) {
  // ================= Town (morning) =================
  const A = base(ctx, { fog: 0xeccaa0, fogDensity: 0.0019, env: 0.45 });
  const sk = FX.sky({ top: 0x3a6ab8, mid: 0xeccaa0, bot: 0xeccaa0, sunDir: [1, 0.16, -0.7], sunCol: 0xffd09a, sunSize: 1.2, glow: 0.9, clouds: 0.55, cloudCol: 0xffeede });
  A.add(sk);
  const sunL = sun(A.scene, { color: 0xffd6a4, intensity: 3.2, dir: [1, 0.5, -0.7], size: 60, map: 2048 });
  hemi(A.scene, 0xa8c4f0, 0x6a5a40, 1.0);
  const town = medievalTown(1); A.add(town.group);
  town.chimneys.slice(0, 16).forEach((c, i) => A.reg(A.add(FX.smoke(c, { seed: i, height: 9, size: 1.1, opacity: 0.28, color: 0xd8d4d0, wind: 2.5 }))));
  const birds = [];
  for (let i = 0; i < 12; i++) { const b = makeBird(0x2a2a30); b.scale.setScalar(2.2); A.add(b); birds.push(b); }
  // Crowd: separate stadium loops on the main street (lanes along z) and cross street (lanes along x),
  // stopping short of the market square so nobody walks through stalls, the well or each other.
  const add = (o) => A.add(o), reg = (o) => A.reg(o);
  const mainLanes = [[-3.4, -2.5], [-1.4, -0.5], [0.6, 1.5], [2.6, 3.5]];
  const crossLanes = [[-0.2, 0.7], [1.7, 2.6], [5.4, 6.3], [7.3, 8.2]];
  const loops = [];
  mainLanes.forEach(([l1, l2], i) => { loops.push({ a0: -62, a1: -12, l1, l2, axis: 'z', n: 3 }); loops.push({ a0: 20, a1: 60, l1: l2, l2: l1, axis: 'z', n: 2 }); });
  crossLanes.forEach(([l1, l2]) => { loops.push({ a0: -62, a1: -17, l1, l2, axis: 'x', n: 2 }); loops.push({ a0: 17, a1: 62, l1: l2, l2: l1, axis: 'x', n: 2 }); });
  crowdLoops(add, reg, loops, { era: 'tudor', seed: 100 });
  // shoppers at the stalls and chatting pairs in the square (static, spaced)
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; const tf = townsfolk(300 + i); at(tf.root, Math.cos(a) * 7.2, 0, Math.sin(a) * 7.2 + 4, -a + Math.PI / 2); A.add(tf.root); tf.root.userData.update = (t) => { rest(tf); tf.armR.sh.rotation.x = -0.6 + Math.sin(t * 2 + i) * 0.2; idle(tf, t + i); }; A.reg(tf.root); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1.0; for (let k = 0; k < 2; k++) { const tf = townsfolk(320 + i * 2 + k); const px = Math.cos(a) * 3.6 + (k ? 0.45 : -0.45) * Math.sin(a), pz = Math.sin(a) * 3.6 + 4 - (k ? 0.45 : -0.45) * Math.cos(a); at(tf.root, px, 0, pz, Math.atan2(Math.cos(a) * 3.6 - px, Math.sin(a) * 3.6 + 4 - pz)); A.add(tf.root); tf.root.userData.update = (t) => { rest(tf); tf.armL.sh.rotation.x = -0.5 * Math.max(0, Math.sin(t * 1.3 + k * 2 + i)); tf.armL.el.rotation.x = -0.8; idle(tf, t + i + k); setFace(tf, { mouth: Math.sin(t * 3 + k) > 0.3 ? 'o' : 'smile' }); }; A.reg(tf.root); } }
  const ct = P.cart(); at(ct, -4.6, 0, -24, 0.1); A.add(ct);
  for (let i = 0; i < 2; i++) { const b = P.barrel(0.8); b.position.set(-0.3 + i * 0.6, 0.65, -0.4); ct.add(b); }
  // Hero's corner of the street: bench, plants, barrels, crates, lantern post, hanging sign, wood pile, pigeons.
  const hero = C.everyman(); A.add(hero.root);
  const decor = (o, x, z, ry = 0) => { at(o, x, 0, z, ry); A.add(o); return o; };
  decor(P.bench(), -6.0, -16.6, Math.PI / 2);
  decor(P.pottedPlant(3, 1.1), -6.05, -12.9); decor(P.pottedPlant(7, 0.9), -6.05, -15.1);
  const b1 = P.barrel(0.9); decor(b1, -6.0, -18.0); const b2 = P.barrel(0.8); decor(b2, -6.0, -18.8, 1);
  decor(P.crateStack(4), -6.0, -9.0, Math.PI / 2);
  decor(P.woodPile(2), -6.1, -20.3, Math.PI / 2);
  const lp = decor(P.lanternPost(false), -4.4, -15.6, Math.PI);
  const sign = P.hangingSign(0x6a2a1e, 1); sign.position.set(-6.25, 3.0, -12.4); sign.rotation.y = Math.PI / 2; A.add(sign);
  decor(P.flowerBox(1.0, 5), -6.1, -10.6, Math.PI / 2).position.y = 0.0;
  const bk = P.bucket(0x3a5a6a); decor(bk, -5.95, -14.2);
  const pigeons = []; for (let i = 0; i < 5; i++) { const pg = makePigeon(i); at(pg, -4.6 + (i % 3) * 0.35, 0, -12.6 - Math.floor(i / 3) * 0.5 + (i % 2) * 0.2, i * 1.3); A.add(pg); pigeons.push(pg); }

  const shotsA = [
    { a: 0, b: 6.5, cam: path([[105, 72, 150], [70, 48, 104], [32, 22, 52]], [[0, 0, -10], [-2, 2, -8], [-4, 3, -10]], 38), ease: (u) => ease.inOut(u) },
    { a: 6.5, b: 12.6, cam: (u, s) => ({ pos: V(-3.0, 1.55, lerp(-9.6, -7.2, ease.inOut(u))), look: V(-5.4, 1.35, -12.5 + clamp((s - 2.1) / 3.4) * 2.6), fov: 34, shake: 0.012 }), ease: (u) => u },
  ];
  const shotsD = [
    { a: 25, b: 38, cam: path([[4.6, 1.8, 24], [4.6, 7, 31], [20, 22, 44], [50, 36, 34]], [[0, 1.5, 4], [0, 2, 2], [0, 2, -4], [0, 0, -14]], 40) },
  ];

  // ================= Montage glimpses: real places with depth =================
  const Mg = base(ctx, { fog: 0x0e1830, fogDensity: 0.02, env: 0.3 });
  const back = new THREE.DirectionalLight(0xffffff, 2.2); back.position.set(2, 6, -10); Mg.scene.add(back);
  const key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(3, 4, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); key.shadow.bias = -0.0005; Mg.scene.add(key);
  const mpl = new THREE.PointLight(0xffa040, 3, 7, 2); Mg.scene.add(mpl);
  const mhemi = hemi(Mg.scene, 0x8899bb, 0x2a2622, 0.6);
  const gl = [];
  const mk = (o) => { const g = new THREE.Group(); g.visible = false; Mg.add(g); const sky = FX.sky(o.sky); g.add(sky); gl.push({ ...o, g, sky }); return g; };
  const tudorRow = (g, seed, z, n = 6, x0 = -15, win = 'warm') => { for (let i = 0; i < n; i++) { const h = P.tudorHouse({ seed: seed + i * 7, floors: i % 3 ? 2 : 1, w: 5, win }); at(h, x0 + i * 6.1, 0, z, 0); g.add(h); } };
  const vicRow = (g, seed, z, n = 7, x0 = -16) => { let x = x0; for (let i = 0; i < n; i++) { const w = 4.6 + ((seed + i) % 3) * 0.5; const h = P.victorianHouse({ w, seed: seed + i * 11, floors: i % 4 ? 3 : 2 }); at(h, x + w / 2, 0, z, 0); g.add(h); x += w; } };
  const treeRow = (g, seed, z, n = 10) => { for (let i = 0; i < n; i++) { const t = P.tree(seed + i, 1.2 + (i % 3) * 0.3, i % 4 ? 'round' : 'pine'); at(t, -20 + i * 4.4, 0, z - (i % 2) * 3); g.add(t); } };
  const place = (g, o, x, z, ry = 0, y = 0) => { at(o, x, y, z, ry); g.add(o); return o; };

  // 1 gong farmer — night street
  {
    const g = mk({ fog: 0x0c1630, sky: { top: 0x02040c, mid: 0x0c1630, bot: 0x0c1630, stars: 1.2, glow: 0.2, sunDir: [-0.3, 0.4, -1], sunCol: 0x6a80c0 }, back: 0x8aa4ff, key: 0x5a6aa8, keyI: 0.7, hemiI: 0.45, win: 0.9, pl: [0, 0, 0, 0xffa040, 3] });
    g.add(ground(90, 90, 'cobble', 30, 0x6a7a9a));
    tudorRow(g, 5, -6); tudorRow(g, 40, -17, 7, -18); treeRow(g, 60, -28);
    const moonO = FX.moon([-20, 30, -80], 4); g.add(moonO);
    const cart = place(g, P.cart(), 2.4, -1.6, 0.4); for (let i = 0; i < 2; i++) { const b = P.barrel(0.7); b.position.set(-0.3 + i * 0.6, 0.62, -0.3); cart.add(b); }
    place(g, P.barrel(0.9), -2.6, -3.2); place(g, P.crateStack(9), -3.6, -3.1, 0.3); place(g, P.lanternPost(true), 3.6, -3.0, Math.PI);
    const sg = P.hangingSign(0x3a2a5a, 2); sg.position.set(-1.0, 3.0, -3.9); sg.rotation.y = 0; g.add(sg);
    const gf = C.gongFarmer(); g.add(gf.root);
    g.userData.act = (s) => {
      at(gf.root, -1.4 + s * 0.85, 0, 0, Math.PI / 2); rest(gf); walkDist(gf, s * 0.85, 0.75, { heavy: 0.5 });
      gf.armR.sh.rotation.x = -2.6; gf.armR.el.rotation.x = -0.7; gf.props.shovel.rotation.x = 0.3;
      gf.armL.sh.rotation.x = -0.3; setGrip(gf, 'R', 1); setGrip(gf, 'L', 1); setFace(gf, { lid: 0.4, mouth: 'flat' });
      gf.props.lantern.getWorldPosition(mpl.position); mpl.position.y += 0.12;
    };
  }
  // 2 knocker-up — fog, tapping a bedroom window with the tip of his pole
  {
    const g = mk({ fog: 0x5a6878, sky: { top: 0x3a4658, mid: 0x6a7686, bot: 0x5a6878, glow: 0.1 }, back: 0xc0d0e0, key: 0xc8d4e8, keyI: 0.9, hemiI: 0.6, win: 0.0, pl: [1.6, 3.9, -0.3, 0xffc070, 4] });
    g.add(ground(90, 90, 'cobble', 30, 0x8a8a8a));
    vicRow(g, 9, -4.2); vicRow(g, 70, -20, 8, -18);
    place(g, P.gasLamp(true), 1.6, -0.3); place(g, P.gasLamp(true), -6.5, -0.3); place(g, P.gasLamp(true), 9.5, -0.3);
    place(g, P.bench(), -3.0, -0.8); place(g, P.pottedPlant(4), 2.6, -1.0); place(g, P.barrel(0.8), 3.4, -0.9); place(g, P.crateStack(11), -4.6, -0.7);
    const fogB = FX.fogBank({ count: 20, color: 0xaab4c4, opacity: 0.25, box: [40, 1.5, 20], size: 7, y: 0.4 }); g.add(fogB); g.userData.fogB = fogB;
    const k = C.knockerUp(); g.add(k.root); g.add(k.props.pole);
    const W = V(0, 2.8 + 2.8 * 0.52, -1.19);
    g.userData.act = (s) => {
      at(k.root, -0.15, 0, 0.9, Math.PI + 0.25); rest(k); idle(k, s, 0.3);
      k.chest.rotation.x = -0.08; k.head.rotation.x = -0.5;
      k.root.updateMatrixWorld(true);
      const base = new THREE.Vector3(0.05, 1.02, 0.3).applyMatrix4(k.root.matrixWorld);
      const tap = [0.35, 0.7, 1.05].reduce((m, x) => Math.max(m, Math.max(0, 1 - Math.abs(s - x) / 0.12)), 0);
      k.props.pole.userData.set(base, W.clone().add(V(0, 0, 0.14 * (1 - tap))));
      C.holdPole(k, k.props.pole, 0.5);
      setFace(k, { lid: 0.2, mouth: 'flat', brow: 0.2, look: [0, 1] });
    };
  }
  // 3 leech collector — misty pond, trees and a cottage behind
  {
    const g = mk({ fogD: 0.008, fog: 0x7a9a7a, sky: { top: 0x6a8aa8, mid: 0x9ab89a, bot: 0x7a9a7a, glow: 0.3, clouds: 0.6 }, back: 0xe0ffe0, key: 0xfff4e0, keyI: 1.0, hemiI: 0.7, win: 0, pl: [0, 2, 1, 0xfff0d0, 0] });
    g.add(ground(90, 90, 'grass', 30, 0x8aa070, { y: -0.14 }));
    const w = FX.water(16, 9, { color: 0x2a4a3e, opacity: 0.95, rep: 3, rep2: 2 }); w.position.set(0, -0.1, -0.5); g.add(w); g.userData.water = w;
    for (let i = 0; i < 8; i++) { const rd = P.reeds(i + 1, 25, 2.0); rd.position.set(-7 + i * 2, -0.12, -4.6 - (i % 2) * 0.8); g.add(rd); }
    for (let i = 0; i < 5; i++) { const rd = P.reeds(i + 20, 18, 1.6); rd.position.set(i % 2 ? 5 : -5.5, -0.12, -1 + i * 0.6); g.add(rd); }
    treeRow(g, 80, -14, 11); treeRow(g, 95, -24, 11);
    const cot = P.tudorHouse({ seed: 88, roof: 'thatch', floors: 1, w: 5 }); at(cot, 6, -0.1, -9, -0.5); g.add(cot);
    const fen = P.fence(8); at(fen, -9, -0.1, -6.5); g.add(fen);
    for (let i = 0; i < 6; i++) { const rk = P.rock(i + 9, 0.35 + (i % 3) * 0.15); rk.position.set(-6 + i * 2.4, -0.05, 4.1 - (i % 2) * 0.4); g.add(rk); }
    const mist = FX.fogBank({ count: 12, color: 0xd8e8d8, opacity: 0.12, box: [30, 1, 14], size: 6, y: 0.2 }); g.add(mist); g.userData.fogB = mist;
    const lc = C.leechCollector(); g.add(lc.root);
    g.userData.act = (s) => { at(lc.root, 0.2, -0.5, 0, 0.4); rest(lc); walkDist(lc, s * 0.3, 0.3); lc.armL.sh.rotation.x = -0.9; lc.armL.el.rotation.x = -0.8; lc.chest.rotation.x = 0.25; lc.head.rotation.x = 0.4; lc.armR.sh.rotation.x = -0.5; setFace(lc, { mouth: 'flat', look: [0, -1] }); };
  }
  // 4 groom — a palace gallery receding into the distance
  {
    const g = mk({ fog: 0x3a2614, sky: { top: 0x2a1a0e, mid: 0x3a2614, bot: 0x3a2614 }, back: 0xffc870, key: 0xffe8c8, keyI: 1.0, hemiI: 0.7, win: 0, pl: [0, 3.2, -1.5, 0xffc060, 4] });
    g.add(ground(14, 60, 'marble', 4, 0xffffff));
    g.add(mesh(G('plane', 2.4, 56), M(0x8a1424, { tex: ['fabric', 3, 40], rough: 0.85 }), 0, 0.01, -20, { rx: -Math.PI / 2, cast: false }));
    for (const sx of [-1, 1]) {
      g.add(mesh(G('plane', 60, 8), M(0xd8c8a8, { tex: ['stone', 20, 3] }), sx * 6, 4, -20, { ry: -sx * Math.PI / 2, cast: false }));
      for (let i = 0; i < 10; i++) {
        const z = 2 - i * 5;
        g.add(mesh(G('cyl', 0.35, 0.42, 7, 16), M(0xe0d4bc, { rough: 0.4, tex: ['plaster', 1, 2] }), sx * 3.2, 3.5, z));
        g.add(mesh(G('box', 0.9, 0.3, 0.9), M(0xc8a040, { metal: 0.8, rough: 0.35 }), sx * 3.2, 0.15, z));
        g.add(mesh(G('plane', 2.2, 3.4), M(0xffffff, { tex: ['tapestry', 1, 1.5], rough: 0.9 }), sx * 5.95, 3.6, z - 2.5, { ry: -sx * Math.PI / 2, cast: false }));
        if (i % 2 === 0) place(g, P.pottedPlant(i + 30, 1.3), sx * 4.8, z - 1.2);
      }
    }
    g.add(mesh(G('plane', 12, 8), M(0xd8c8a8, { tex: ['stone', 4, 3] }), 0, 4, -48, { cast: false }));
    g.add(mesh(G('plane', 3, 5), M(0xfff0d0, { emissive: 0xfff0c8, ei: 1.2 }), 0, 3.5, -47.9, { cast: false }));
    g.add(mesh(G('plane', 12, 60), M(0x3a2010, { tex: ['planks', 6, 30] }), 0, 8, -20, { rx: Math.PI / 2, cast: false }));
    for (let i = 0; i < 4; i++) { const ch = P.chandelier(8, 0.8, 1.6); ch.position.set(0, 5.4, -1.5 - i * 10); g.add(ch); }
    place(g, P.bench(), -2.2, -6, Math.PI / 2); place(g, P.bench(), 2.2, -11, -Math.PI / 2);
    const gr = C.groom(); g.add(gr.root);
    g.userData.act = (s) => { at(gr.root, 0, 0, 0, -0.5); rest(gr); gr.props.towel.visible = true; gr.chest.rotation.x = 0.5 * ss(0, 0.8, s); gr.head.rotation.x = 0.3; gr.armL.sh.rotation.x = -0.9; gr.armL.el.rotation.x = -0.9; setGrip(gr, 'L', 0.9); gr.armR.sh.rotation.x = 0.3; gr.armR.sh.rotation.z = -0.5; gr.legR.hip.rotation.x = 0.35; gr.legR.knee.rotation.x = 0.2; setFace(gr, { mouth: 'smile', lid: 0.35 }); };
  }
  // 5 turnspit — a kitchen with the boy gripping the crank
  {
    const g = mk({ fog: 0x2a1408, sky: { top: 0x1a0c06, mid: 0x2a1408, bot: 0x2a1408 }, back: 0xff9a50, key: 0xffd8b0, keyI: 0.8, hemiI: 0.55, win: 0, pl: [0, 0.8, -2.6, 0xff8a3a, 6] });
    g.add(ground(30, 30, 'stone', 8, 0x9a8a7a));
    g.add(mesh(G('plane', 30, 7), M(0xb8a890, { tex: ['stone', 10, 2] }), 0, 3.5, -3.6, { cast: false }));
    for (const sx of [-1, 1]) g.add(mesh(G('plane', 12, 7), M(0xb8a890, { tex: ['stone', 4, 2] }), sx * 7, 3.5, 2, { ry: -sx * Math.PI / 2, cast: false }));
    g.add(mesh(G('plane', 14, 12), M(0x3a2414, { tex: ['planks', 6, 6] }), 0, 5.2, 2, { rx: Math.PI / 2, cast: false }));
    for (let x = -6; x <= 6; x += 2) g.add(mesh(G('box', 0.3, 0.3, 12), M(0x3a2414, { tex: ['planks', 0.2, 6] }), x, 5.0, 2));
    for (const sx of [-1, 1]) g.add(mesh(G('box', 0.8, 3.2, 1.0), M(0x8a7a68, { tex: ['stone', 1, 2] }), sx * 2.0, 1.6, -3.1));
    g.add(mesh(G('box', 4.8, 0.8, 1.1), M(0x8a7a68, { tex: ['stone', 2, 0.5] }), 0, 3.6, -3.05));
    g.add(mesh(G('box', 3.2, 3.0, 0.1), M(0x120a06), 0, 1.6, -3.5));
    const f = FX.fire({ width: 1.2, light: false, embers: 30, count: 10 }); f.position.set(0, 0.15, -2.8); g.add(f); g.userData.fire = f;
    for (let i = 0; i < 5; i++) g.add(mesh(G('cyl', 0.1, 0.1, 1.2, 8), M(0x2a1a10, { rough: 1 }), -0.6 + i * 0.3, 0.2, -2.8, { rz: Math.PI / 2, ry: (i - 2) * 0.2 }));
    for (const sx of [-1, 1]) g.add(mesh(G('box', 0.08, 1.3, 0.08), M(0x2a2a2a, { metal: 0.8, rough: 0.4 }), sx * 1.45, 0.65, -2.5));
    const spit = new THREE.Group(); spit.position.set(0, 1.25, -2.5); g.add(spit);
    spit.add(mesh(G('cyl', 0.022, 0.022, 3.2, 8), M(0x3a3a3a, { metal: 1, rough: 0.35 }), 0, 0, 0, { rz: Math.PI / 2 }));
    const pig = P.roastPig(0.8); spit.add(pig);
    const crank = new THREE.Group(); crank.position.set(1.6, 0, 0); spit.add(crank);
    crank.add(mesh(G('box', 0.04, 0.34, 0.04), M(0x3a3a3a, { metal: 1 }), 0, -0.15, 0));
    const handle = mesh(G('cyl', 0.025, 0.025, 0.2, 8), M(0x6a4a2a), 0.08, -0.32, 0, { rz: Math.PI / 2 }); crank.add(handle);
    const rail = new THREE.Group(); rail.add(mesh(G('cyl', 0.03, 0.03, 4, 8), M(0x2a2a2a, { metal: 0.8 }), 0, 0, 0, { rz: Math.PI / 2 }));
    for (const x of [-1.8, 1.8]) rail.add(mesh(G('cyl', 0.008, 0.008, 0.7, 4), M(0x2a2a2a, { metal: 0.8 }), x, 0.35, 0));
    for (let i = 0; i < 6; i++) { rail.add(mesh(G('torus', 0.03, 0.006, 4, 8), M(0x2a2a2a, { metal: 0.8 }), -1.5 + i * 0.6, -0.04, 0, { cast: false })); const pot = P.copperPot(0.8); pot.rotation.x = Math.PI; pot.position.set(-1.5 + i * 0.6, -0.36, 0); rail.add(pot); }
    rail.position.set(-3.8, 4.3, -1.0); g.add(rail);
    place(g, P.table(2.4, 1.0), -4.2, 0.2); place(g, P.barrel(0.9), 3.4, -2.6); place(g, P.barrel(0.8), 4.1, -2.4, 1); place(g, P.sack(), 4.0, -1.4); place(g, P.woodPile(4), -2.9, -2.9);
    for (let i = 0; i < 8; i++) g.add(mesh(G('sphere', 0.09, 10, 8), M([0xd84030, 0xe8a030, 0x8ab040, 0xc88a4a][i % 4], { rough: 0.6 }), -5 + i * 0.25, 0.92, 0.2 + (i % 2) * 0.2));
    const b = C.turnspitBoy(); g.add(b.root);
    g.userData.act = (s) => {
      const a = s * 4.2; spit.rotation.x = a;
      at(b.root, 2.05, 0, -1.7, -Math.PI / 2 - 0.15); rest(b); b.chest.rotation.x = 0.18;
      g.updateMatrixWorld(true);
      const hp = handle.getWorldPosition(new THREE.Vector3());
      reachArm(b, 'R', hp.clone().add(V(0.05, 0, 0)), [-0.6, -1, 0.4]); reachArm(b, 'L', hp.clone().add(V(-0.06, 0, 0)), [0.6, -1, 0.4]);
      setGrip(b, 'R', 1); setGrip(b, 'L', 1);
      setFace(b, { lid: 0.5, brow: -0.6, mouth: 'frown' });
      mpl.intensity = 6 + Math.sin(s * 12) * 0.8;
    };
  }
  // 6 pure finder — a market street, droppings on the cobbles, pigeons pecking
  {
    const g = mk({ fog: 0xa89a80, sky: { top: 0x8a9ab0, mid: 0xc8bca8, bot: 0xa89a80, glow: 0.3, clouds: 0.8, cloudCol: 0xe8e4dc }, back: 0xffe8c8, key: 0xfff0dc, keyI: 1.0, hemiI: 0.7, win: 0, pl: [0, 2, 1, 0xfff0d0, 0] });
    g.add(ground(90, 90, 'cobble', 30, 0x9a9080));
    vicRow(g, 31, -5.5); vicRow(g, 90, -22, 8, -18);
    place(g, P.stall(0xc02a2a, 2), -3.2, -2.0); place(g, P.stall(0x2a5aa0, 3), 3.6, -2.2);
    place(g, P.crateStack(14), -5.6, -1.6); place(g, P.sack(), 5.8, -1.2); place(g, P.barrel(0.8), 1.4, -2.6);
    const drops = []; for (let i = 0; i < 4; i++) { const d = grp(mesh(G('sphere', 0.035, 8, 6), M(0x3e2810, { rough: 0.35 }), 0, 0.02, 0, { s: [1.5, 0.6, 1] }), mesh(G('sphere', 0.025, 8, 6), M(0x4a3018, { rough: 0.35 }), 0.03, 0.035, 0.01, { s: [1.3, 0.6, 1] })); place(g, d, -0.9 + i * 0.6, 0.6 + (i % 2) * 0.3); drops.push(d); }
    const pgs = []; for (let i = 0; i < 4; i++) { const pg = makePigeon(i + 3); place(g, pg, 1.4 + (i % 2) * 0.4, -0.2 + i * 0.25, -1 + i); pgs.push(pg); }
    const pf = C.pureFinder(); g.add(pf.root);
    g.userData.act = (s) => {
      pgs.forEach((p, i) => pigeonAct(p, s + i));
      at(pf.root, -0.3, 0, -0.2, 0.6); rest(pf); pf.chest.rotation.x = 0.7; pf.armR.sh.rotation.x = -1.2 + Math.sin(s * 4) * 0.15; setGrip(pf, 'R', 0.7); pf.armL.sh.rotation.x = -0.5;
      pf.legL.hip.rotation.x = -0.55; pf.legL.knee.rotation.x = 0.75; pf.legL.foot.rotation.x = -0.2; pf.legR.knee.rotation.x = 0.25; pf.legR.hip.rotation.x = 0.1;
      pf.hips.position.y = pf.baseHipY - 0.08; setFace(pf, { look: [0, -1], mouth: 'flat' });
    };
  }
  // 7 lamplighter — dusk, ladder leaning on the post, flame end of the pole into the lamp
  {
    const g = mk({ fog: 0x4a3a62, sky: { top: 0x1a1a4a, mid: 0xc07a8a, bot: 0x6a4a72, glow: 0.6, sunDir: [1, 0.05, -0.3], sunCol: 0xff9a70, sunSize: 1.0 }, back: 0xffb0c0, key: 0xe0c8e0, keyI: 0.8, hemiI: 0.55, win: 0.7, pl: [0.6, 3.9, -0.2, 0xffc070, 0] });
    g.add(ground(90, 90, 'cobble', 30, 0x8a8090));
    vicRow(g, 12, -6); vicRow(g, 110, -22, 8, -18);
    const lp = P.gasLamp(false); at(lp, 0.6, 0, -0.2); g.add(lp);
    for (let i = 1; i < 4; i++) place(g, P.gasLamp(true), 0.6 - i * 7, -0.2); for (let i = 1; i < 3; i++) place(g, P.gasLamp(false), 0.6 + i * 7, -0.2);
    place(g, P.bench(), -2.4, -1.4); place(g, P.pottedPlant(9), 2.0, -2.6);
    const l = C.lamplighter(); g.add(l.root); g.add(l.props.pole); g.add(l.props.ladder);
    l.props.ladder.position.set(0.6, 0, 0.75); l.props.ladder.rotation.set(-0.29, 0, 0); // feet out from the post, top resting on the crossbar
    g.userData.act = (s) => {
      at(l.root, -0.45, 0, 0.95, Math.PI - 0.55); rest(l); idle(l, s, 0.3); l.head.rotation.x = -0.45;
      l.root.updateMatrixWorld(true);
      const base = new THREE.Vector3(0.05, 1.05, 0.3).applyMatrix4(l.root.matrixWorld);
      const lampMouth = V(0.6, 3.72, -0.2), aim = V(0.6, 3.72, -0.2).lerp(base, -0.0);
      const reach = ss(0.2, 0.8, s);
      l.props.pole.userData.set(base, lampMouth.clone().lerp(base.clone().add(V(0.4, 2.2, -0.4)), 1 - reach));
      C.holdPole(l, l.props.pole, 0.45);
      const on = ss(1.0, 1.25, s); lp.userData.glass.emissiveIntensity = on * 1.6; mpl.intensity = 5 * on; mpl.position.set(0.6, 3.9, -0.2);
      setFace(l, { mouth: 'smile', look: [0, 1] });
    };
  }
  const mStarts = [12.6, 14.3, 16.0, 17.7, 19.4, 21.1, 22.8, 25.0];

  // ================= Title =================
  const T = base(ctx, { bg: 0x050407, env: 0.6 });
  T.scene.fog = new THREE.FogExp2(0x050407, 0.035);
  const floor = mesh(G('plane', 80, 80), M(0x141018, { rough: 0.22, metal: 0.6 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false }); T.add(floor);
  const goldM = new THREE.MeshStandardMaterial({ color: 0xe8b858, metalness: 1, roughness: 0.26, envMapIntensity: 1.2 });
  const goldDark = new THREE.MeshStandardMaterial({ color: 0xc89838, metalness: 1, roughness: 0.32 });
  const txt = (s, size, depth) => { const g = new TextGeometry(s, { font: fonts.optimer, size, depth, curveSegments: 10, bevelEnabled: true, bevelThickness: depth * 0.12, bevelSize: size * 0.025, bevelSegments: 4 }); g.computeBoundingBox(); const bb = g.boundingBox; g.translate(-(bb.max.x + bb.min.x) / 2, 0, -depth / 2); return g; };
  const seven = mesh(txt('7', 3.4, 0.9), goldM, 0, 0, 0); T.add(seven);
  const line1 = mesh(txt('WEIRDEST JOBS', 0.82, 0.3), goldM, 0, 0, 0); T.add(line1);
  const line2 = mesh(txt('THAT ACTUALLY EXISTED', 0.36, 0.12), goldDark, 0, 0, 0); T.add(line2);
  const tKey = new THREE.SpotLight(0xfff0d8, 150, 40, 0.5, 0.6, 1.6); tKey.position.set(4, 9, 8); tKey.target.position.set(0, 1.5, 0); tKey.castShadow = true; tKey.shadow.mapSize.set(2048, 2048); T.add(tKey); T.add(tKey.target);
  const sweep = new THREE.PointLight(0xffe8b0, 0, 8, 1.5); T.add(sweep);
  const rim = new THREE.DirectionalLight(0x8090ff, 0.9); rim.position.set(-3, 5, -10); T.add(rim);
  T.add(new THREE.AmbientLight(0x30283a, 0.6));
  const spot4 = new THREE.SpotLight(0xffe0a0, 0, 30, 0.22, 0.4, 1.2); spot4.castShadow = true; T.add(spot4); T.add(spot4.target);
  const dust = FX.particles({ count: 260, box: [18, 8, 10], center: [0, 4, -2], mode: 'drift', color: 0xffd890, size: 0.04, opacity: 0.5, additive: true, seed: 8 }); T.add(dust); T.reg(dust);
  const burst = FX.particles({ count: 120, box: [6, 3, 3], center: [0, 0, 0.5], mode: 'rise', color: 0xd8c8b0, size: 0.12, opacity: 0.5, seed: 4, speed: 0.6 }); T.add(burst); T.reg(burst);
  const silM = new THREE.MeshStandardMaterial({ color: 0x0a0a0e, roughness: 0.6, metalness: 0.1 });
  const makers = [C.gongFarmer, C.knockerUp, C.leechCollector, C.groom, C.turnspitBoy, C.pureFinder, C.lamplighter];
  const sils = makers.map((f, i) => {
    const rgg = f(); const a = (i - 3) * 0.32;
    const ped = mesh(G('cyl', 0.7, 0.8, 0.6, 24), M(0x1a1620, { rough: 0.3, metal: 0.5 }), 0, 0.3, 0);
    const holder = grp(ped, rgg.root); rgg.root.position.y = 0.6;
    holder.position.set(Math.sin(a) * 9, 0, -Math.cos(a) * 9 + 2.5); holder.rotation.y = -a;
    T.add(holder);
    const orig = [];
    rgg.root.traverse((o) => { if (o.isMesh) { orig.push([o, o.material]); o.material = silM; } });
    rgg.props?.towel && (rgg.props.towel.visible = true);
    return { rig: rgg, holder, orig };
  });
  const q = FX.textSprite('?', { color: '#ffe8a0', size: 150 }); q.scale.multiplyScalar(1.4); T.add(q); q.visible = false;

  const shotsE = [
    { a: 38, b: 44.6, cam: (u) => ({ pos: V(lerp(-1.5, 1.2, u), lerp(3.2, 2.6, u), lerp(15, 11.5, u)), look: V(0, 2.2, 0), fov: 36 }) },
    { a: 44.6, b: 47.6, cam: (u, s) => { const tgt = sils[3].holder.position; return { pos: V(lerp(2, 1.0, ease.out(clamp(s / 0.5))), lerp(2.6, 2.0, ease.out(clamp(s / 0.5))), lerp(8, tgt.z + 5.5, ease.out(clamp(s / 0.5)))), look: V(0, lerp(2.0, 1.7, ease.out(clamp(s / 0.5))), lerp(0, tgt.z, ease.out(clamp(s / 0.5)))), fov: 32 }; }, ease: (u) => u },
    { a: 47.6, b: 50, cam: (u) => ({ pos: V(0, lerp(2.6, 2.0, u), lerp(12, 1.2, ease.in(u))), look: V(0, 2.0, 0), fov: lerp(36, 50, ease.in(u)) }), ease: (u) => u },
  ];

  return {
    scene: A.scene, camera: A.camera,
    post: { bloom: 0.45, threshold: 0.88, vignette: 0.32, sat: 1.08, contrast: 1.04, tint: [1.02, 1.0, 0.97] },
    update(lt) {
      // ---- town
      if (lt < 12.6 || (lt >= 25 && lt < 38)) {
        P.WIN.warm.emissiveIntensity = 0; P.WIN.cool.emissiveIntensity = 0;
        A.tick(lt); sk.userData.u.time.value = lt;
        birds.forEach((b, i) => { const ph = lt * 0.06 + i * 0.013; b.position.set(-80 + ((ph * 900 + i * 7) % 200), 26 + Math.sin(i * 2.3) * 4 + Math.sin(lt + i) * 0.6, -10 + (i % 4) * 4 - lt * 0.6); b.rotation.y = Math.PI / 2; flap(b, lt + i * 0.3); });
        pigeons.forEach((p, i) => pigeonAct(p, lt + i * 0.7));
        rest(hero);
        const walkSpeed = 0.78;
        if (lt < 8.6) {
          at(hero.root, -5.4, 0, -14, 0);
          const st = ss(6.5, 7.2, lt) * (1 - ss(8.0, 8.6, lt));
          hero.armL.sh.rotation.z = 0.12 + st * 2.6; hero.armR.sh.rotation.z = -0.12 - st * 2.6; hero.armL.el.rotation.z = st * 0.6; hero.armR.el.rotation.z = -st * 0.6;
          hero.chest.rotation.x = -st * 0.2; hero.head.rotation.x = -st * 0.3;
          setGrip(hero, 'L', 0.1 + st * 0.6); setGrip(hero, 'R', 0.1 + st * 0.6);
          setFace(hero, { lid: st * 0.9, mouth: st > 0.4 ? 'o' : 'smile', brow: 0 });
        } else if (lt < 12.0) {
          const s = lt - 8.6; const k = ss(0, 0.6, s) * (1 - ss(3.0, 3.4, s));
          const d = walkSpeed * (s - 0.3 * (1 - ss(0, 0.6, s)));
          at(hero.root, -5.4, 0, -14 + Math.max(0, d), 0);
          walkDist(hero, Math.max(0, d), 0.85 * Math.max(0.15, k)); setFace(hero, { mouth: 'smile', lid: 0.1 }); idle(hero, lt);
        } else {
          at(hero.root, -5.4, 0, -14 + walkSpeed * 3.1, 0);
          const k = ss(12.0, 12.25, lt);
          hero.head.rotation.z = 0.25 * k; hero.head.rotation.x = -0.1 * k;
          setFace(hero, { mouth: 'flat', brow: -0.6 * k, browY: 0.6 * k, look: [0, 0] });
          hero.armR.sh.rotation.x = -0.6 * k; hero.armR.el.rotation.x = -1.6 * k; setGrip(hero, 'R', 0.5);
        }
        runShots(lt < 12.6 ? shotsA : shotsD, lt, A.camera);
        sunL.userData.focus(lt < 6.5 ? V(0, 0, -10) : lt < 12.6 ? V(-5, 0, -13) : V(0, 0, 0), lt < 6.5 ? 70 : lt < 12.6 ? 12 : 55);
        return { scene: A.scene, camera: A.camera, flash: lt > 12.0 && lt < 12.08 ? 0.2 : 0 };
      }
      // ---- montage
      if (lt < 25) {
        let k = 0; while (k < 6 && lt >= mStarts[k + 1]) k++;
        const s = lt - mStarts[k], dur = mStarts[k + 1] - mStarts[k];
        gl.forEach((x, i) => (x.g.visible = i === k));
        const G0 = gl[k];
        Mg.scene.fog.color.setHex(G0.fog); Mg.scene.background.setHex(G0.fog); Mg.scene.fog.density = G0.fogD ?? 0.02;
        back.color.setHex(G0.back); key.color.setHex(G0.key); key.intensity = G0.keyI; mhemi.intensity = G0.hemiI;
        P.WIN.warm.emissiveIntensity = G0.win; P.WIN.cool.emissiveIntensity = G0.win;
        const [px, py, pz, pc, pi] = G0.pl; mpl.position.set(px, py, pz); mpl.color.setHex(pc); mpl.intensity = pi;
        G0.sky.userData.u.time.value = lt;
        G0.g.userData.act?.(s);
        G0.g.userData.water?.userData.update(lt);
        G0.g.userData.fire?.userData.update(lt);
        G0.g.userData.fogB?.userData.update(lt);
        const push = ease.inOut(clamp(s / dur));
        Mg.camera.position.set(lerp(-0.9, 0.9, push), 1.45 + (k === 2 ? -0.25 : 0) + (k === 1 || k === 6 ? 0.25 : 0), lerp(6.2, 4.9, push));
        Mg.camera.lookAt(0, 1.5 + (k === 1 || k === 6 ? 0.9 : 0) + (k === 2 ? -0.4 : 0), 0);
        if (Mg.camera.fov !== 38) { Mg.camera.fov = 38; Mg.camera.updateProjectionMatrix(); }
        const flash = s < 0.08 ? 0.25 * (1 - s / 0.08) : 0;
        return { scene: Mg.scene, camera: Mg.camera, flash, post: { bloom: 0.5, threshold: 0.9, vignette: 0.45, contrast: 1.08 } };
      }
      // ---- title
      T.tick(lt);
      const hitK = ease.outBack(clamp((lt - 38.6) / 0.5));
      seven.position.set(0, lerp(9, 2.15, clamp((lt - 38.6) / 0.4) ** 2), 0); seven.scale.setScalar(lt < 38.6 ? 0.001 : 0.9 + 0.1 * hitK);
      seven.rotation.y = Math.sin(lt * 0.4) * 0.12;
      const l1 = ease.out(clamp((lt - 39.6) / 0.9)); line1.position.set(0, lerp(0.2, 1.05, l1), 1.2); line1.scale.setScalar(Math.max(0.001, l1));
      const l2 = ease.out(clamp((lt - 40.6) / 0.9)); line2.position.set(0, lerp(0.1, 0.45, l2), 1.0); line2.scale.setScalar(Math.max(0.001, l2));
      const sw = clamp((lt - 40.2) / 1.6);
      sweep.position.set(lerp(-6, 6, sw), 2.4, 2.2); sweep.intensity = Math.sin(sw * Math.PI) * 25;
      burst.visible = lt > 38.95 && lt < 43; burst.material.opacity = 0.5 * (1 - clamp((lt - 39) / 3));
      const s4 = ss(45.0, 45.25, lt) * (1 - ss(47.4, 47.8, lt));
      const tgt = sils[3].holder.position;
      spot4.position.set(tgt.x, 9, tgt.z + 3); spot4.target.position.set(tgt.x, 1.2, tgt.z); spot4.intensity = 260 * s4;
      if (s4 > 0.01) sils[3].orig.forEach(([o, m]) => (o.material = m)); else sils[3].orig.forEach(([o]) => (o.material = silM));
      sils.forEach((x, i) => { rest(x.rig); idle(x.rig, lt + i); if (i === 3) { x.rig.props.towel.visible = true; x.rig.armL.sh.rotation.x = -0.9; x.rig.armL.el.rotation.x = -0.9; x.rig.chest.rotation.x = 0.15; } });
      q.visible = s4 > 0.01; q.position.set(tgt.x, 3.4 + Math.sin(lt * 4) * 0.05, tgt.z); q.material.opacity = s4; q.scale.set(1.4 * 1.6 * s4, 1.4 * s4, 1);
      tKey.intensity = 150 * ss(38.6, 39.0, lt) * (1 - s4 * 0.75);
      runShots(shotsE, lt, T.camera);
      const shakeAmt = Math.max(0, 1 - (lt - 38.95) / 0.5) * (lt > 38.95 ? 1 : 0);
      if (shakeAmt > 0) T.camera.position.add(V(Math.sin(lt * 90) * 0.06 * shakeAmt, Math.cos(lt * 77) * 0.06 * shakeAmt, 0));
      return { scene: T.scene, camera: T.camera, flash: lt > 38.95 && lt < 39.15 ? 0.35 * (1 - (lt - 38.95) / 0.2) : 0, fade: ss(49.5, 50, lt), post: { bloom: 0.7, threshold: 0.8, radius: 0.5, vignette: 0.55, contrast: 1.1, sat: 1.1 } };
    },
  };
}
