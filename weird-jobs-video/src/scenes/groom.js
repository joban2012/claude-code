// SCENE 5 — THE GROOM OF THE STOOL (3:55–5:05), local time 0..70
import * as THREE from 'three';
import { base, sun, hemi, runShots, path, V, ground, surround, P, FX, M, G, mesh, grp, at, rest, walk, idle, setFace, rng, clamp, ss, ease, lerp } from './common.js';
import * as C from './cast.js';
import { lookAtWorld } from '../characters.js';

export function groom(ctx) {
  // ===== Palace exterior =====
  const A = base(ctx, { fog: 0xe8dcc8, fogDensity: 0.0022, env: 0.5 });
  const sk = FX.sky({ top: 0x2f6ac8, mid: 0xe8dcc8, bot: 0xe8dcc8, sunDir: [0.4, 0.55, 0.7], sunCol: 0xfff0d0, sunSize: 1, glow: 0.7, clouds: 0.5 }); A.add(sk);
  const sunL = sun(A.scene, { color: 0xfff0d8, intensity: 3.4, dir: [0.5, 0.8, 0.9], size: 45 });
  hemi(A.scene, 0xa8c8ff, 0x6a5a40, 1.0);
  A.add(surround({ seed: 9, inner: 75, trees: 2800 }));
  const pal = P.palace(); at(pal, 0, 0, -10); A.add(pal);
  const flags = [];
  for (const x of [-15, -6, 6, 15]) { const f = P.flag(x % 2 ? 0xc0182a : 0x1a3a8a, 3); f.position.set(x, 21.5, -4.5 - (Math.abs(x) > 10 ? 0.5 : 0)); f.scale.setScalar(1.2); A.add(f); A.reg(f); flags.push(f); }
  // courtyard: gravel paths, hedges, fountain
  A.add(mesh(G('plane', 60, 50), M(0xe8dcc0, { tex: ['cobble', 18, 15], rough: 0.85 }), 0, 0.02, 20, { rx: -Math.PI / 2, cast: false }));
  const hedgeM = M(0x3a6a2a, { rough: 0.95, tex: ['grass', 2, 1] });
  const hedges = new THREE.Group();
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { hedges.add(mesh(G('box', 8, 1.2, 1.2), hedgeM, s * (7 + i * 0.0), 0.6, 10 + i * 9)); hedges.add(mesh(G('box', 1.2, 1.2, 7), hedgeM, s * 11, 0.6, 14 + i * 9)); }
  for (let i = 0; i < 14; i++) { const sx = i % 2 ? 1 : -1; hedges.add(mesh(G('sphere', 0.8, 14, 10), hedgeM, sx * 4.5, 1.6, 6 + Math.floor(i / 2) * 5)); hedges.add(mesh(G('cyl', 0.5, 0.6, 0.8, 12), M(0xc8b8a0, { tex: ['stone', 1, 0.3] }), sx * 4.5, 0.4, 6 + Math.floor(i / 2) * 5)); }
  A.add(hedges);
  const fount = new THREE.Group();
  fount.add(mesh(G('cyl', 3.2, 3.4, 0.8, 32), M(0xd8cbb0, { tex: ['stone', 4, 0.5] }), 0, 0.4, 0));
  const fw = FX.water(6, 6, { color: 0x4a8aa0, opacity: 0.9, rep: 1, rep2: 1 }); fw.geometry = new THREE.CircleGeometry(3.0, 32); fw.position.y = 0.72; fount.add(fw); A.reg(fw);
  fount.add(mesh(G('cyl', 0.3, 0.5, 2.5, 16), M(0xd8cbb0, { tex: ['marble', 1, 1] }), 0, 1.6, 0));
  fount.add(mesh(G('cyl', 1.2, 0.4, 0.4, 24), M(0xd8cbb0, { tex: ['marble', 1, 1] }), 0, 2.9, 0));
  const spray = FX.particles({ count: 120, box: [0.6, 2.2, 0.6], center: [0, 2.9, 0], mode: 'rise', color: 0xe8f8ff, size: 0.07, opacity: 0.7, seed: 14, speed: 1.4 }); fount.add(spray); A.reg(spray);
  at(fount, 0, 0, 18); A.add(fount);
  const guards = [];
  for (const x of [-2.6, 2.6]) { const g = C.councillor(x > 0 ? 1 : 2); A.add(g.root); at(g.root, x, 0, -3.8, 0); guards.push(g); const pike = mesh(G('cyl', 0.02, 0.02, 2.6, 6), M(0x6a4a2a), 0, 0.4, 0); pike.add(mesh(G('cone', 0.06, 0.3, 6), M(0xc0c0c8, { metal: 1, rough: 0.3 }), 0, 1.4, 0)); g.armR.hand.add(pike); }
  const strollers = []; for (let i = 0; i < 8; i++) { const c = C.councillor(i); A.add(c.root); strollers.push(c); }

  // ===== Great hall (throne + council) =====
  const B = base(ctx, { bg: 0x1a1008, env: 0.45 });
  const HW = 14, HD = 30, HH = 9;
  B.add(mesh(G('plane', HW, HD), M(0xffffff, { tex: ['marble', 5, 10], rough: 0.25 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false }));
  const wallM = M(0xd8c8a8, { tex: ['stone', 4, 3] });
  B.add(mesh(G('plane', HW, HH), wallM, 0, HH / 2, -HD / 2, { cast: false }));
  B.add(mesh(G('plane', HW, HH), wallM, 0, HH / 2, HD / 2, { ry: Math.PI, cast: false }));
  for (const s of [-1, 1]) B.add(mesh(G('plane', HD, HH), M(0xd8c8a8, { tex: ['stone', 8, 3] }), s * HW / 2, HH / 2, 0, { ry: -s * Math.PI / 2, cast: false }));
  B.add(mesh(G('plane', HW, HD), M(0x4a2a18, { tex: ['planks', 6, 12] }), 0, HH, 0, { rx: Math.PI / 2, cast: false }));
  for (let z = -HD / 2 + 2; z < HD / 2; z += 3) B.add(mesh(G('box', HW, 0.4, 0.4), M(0x3a2010, { tex: ['planks', 4, 0.2] }), 0, HH - 0.2, z));
  B.add(mesh(G('plane', 3, HD - 4), M(0x9a1424, { tex: ['fabric', 3, 20], rough: 0.85 }), 0, 0.01, 0, { rx: -Math.PI / 2, cast: false }));
  for (const s of [-1, 1]) B.add(mesh(G('plane', 0.15, HD - 4), M(0xd8a840, { metal: 0.7, rough: 0.4 }), s * 1.55, 0.012, 0, { rx: -Math.PI / 2, cast: false }));
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const z = -HD / 2 + 3 + i * 4.5;
    B.add(mesh(G('cyl', 0.45, 0.55, HH, 16), M(0xe8dcc4, { rough: 0.35, tex: ['plaster', 1, 3] }), s * 4.6, HH / 2, z));
    B.add(mesh(G('box', 1.3, 0.4, 1.3), M(0xd8a840, { metal: 0.8, rough: 0.35 }), s * 4.6, 0.2, z));
    const tp = mesh(G('plane', 3, 4.5), M(0xffffff, { tex: ['tapestry', 1, 1.5], rough: 0.9 }), s * (HW / 2 - 0.05), 4.2, z + 2.2, { ry: -s * Math.PI / 2, cast: false }); B.add(tp);
    const win = mesh(G('plane', 1.4, 3.6), M(0xfff4d8, { emissive: 0xfff0c8, ei: 1.6 }), s * (HW / 2 - 0.04), 6.6, z, { ry: -s * Math.PI / 2, cast: false }); B.add(win);
  }
  // dais + throne
  B.add(mesh(G('box', 7, 0.5, 4), M(0xd8cbb0, { tex: ['marble', 2, 1] }), 0, 0.25, -HD / 2 + 2.5));
  B.add(mesh(G('box', 5, 0.3, 3), M(0x9a1424, { tex: ['fabric', 2, 2] }), 0, 0.62, -HD / 2 + 2.5));
  const thr = P.throne(); at(thr, 0, 0.75, -HD / 2 + 2.2); B.add(thr);
  for (const s of [-1, 1]) { const b = P.banner(s > 0 ? 0x8a1424 : 0x1a2a6a, 1.6, 5); b.position.set(s * 2.8, 7.6, -HD / 2 + 0.1); B.add(b); }
  const crest = mesh(G('circle', 1.2, 6), M(0xe0b040, { metal: 1, rough: 0.25 }), 0, 6.6, -HD / 2 + 0.06, { cast: false }); B.add(crest);
  const chans = [];
  for (const z of [-8, 0, 8]) { const ch = P.chandelier(10, 1.3, 4); ch.position.set(0, HH - 2.5, z); B.add(ch); chans.push(ch); }
  const stool = P.closeStool(); at(stool, 3.2, 0.5, -HD / 2 + 3.2, -0.4); B.add(stool);
  // council table at the far end
  const ct = P.table(5.2, 1.6, 0.85, M(0x4a2a18, { tex: ['planks', 2, 1], rough: 0.4 })); at(ct, 0, 0, 9); B.add(ct);
  const map = mesh(G('plane', 1.4, 1.0), M(0xe8d8b0, { rough: 0.9 }), -0.6, 0.9, 9, { rx: -Math.PI / 2, rz: 0.2, cast: false }); B.add(map);
  for (let i = 0; i < 3; i++) { const c = P.candle(3); c.position.set(-1.6 + i * 1.6, 0.89, 9.3); B.add(c); }
  const goblets = []; for (let i = 0; i < 4; i++) { const g = mesh(G('cyl', 0.05, 0.03, 0.16, 10), M(0xe0b040, { metal: 1, rough: 0.25 }), -2 + i * 1.3, 0.97, 8.6); B.add(g); goblets.push(g); }
  const councillors = [];
  for (let i = 0; i < 6; i++) { const c = C.councillor(i); const side = i < 3 ? -1 : 1, k = i % 3; at(c.root, -1.6 + k * 1.6, 0, 9 + side * 1.35, side < 0 ? 0 : Math.PI); B.add(c.root); councillors.push(c); }
  const king = C.king(); B.add(king.root);
  const gr = C.groom(); B.add(gr.root);
  const courtiers = []; for (let i = 0; i < 4; i++) { const c = C.councillor(i + 3); at(c.root, (i % 2 ? 1 : -1) * 2.6, 0, -6 + Math.floor(i / 2) * 3, (i % 2 ? -1 : 1) * Math.PI / 2); B.add(c.root); courtiers.push(c); }
  const sunIn = new THREE.DirectionalLight(0xfff0d0, 2.2); sunIn.position.set(-10, 14, 4); sunIn.castShadow = true; sunIn.shadow.mapSize.set(2048, 2048); Object.assign(sunIn.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 }); sunIn.shadow.bias = -0.0005; B.add(sunIn);
  hemi(B.scene, 0xffe8c8, 0x5a3020, 0.9);
  const warm = new THREE.PointLight(0xffb060, 16, 16, 1.5); warm.position.set(0, 5, -10); B.add(warm);
  const warm2 = new THREE.PointLight(0xffb060, 9, 14, 1.5); warm2.position.set(0, 6.5, 9); B.add(warm2);
  const dust = FX.particles({ count: 300, box: [12, 7, 26], center: [0, 3.5, 0], mode: 'drift', color: 0xffe8b0, size: 0.03, opacity: 0.7, additive: true, seed: 33 }); B.add(dust); B.reg(dust);
  const throneZ = -HD / 2 + 2.2;

  const shotsA = [
    { a: 0, b: 13, cam: path([[0, 1.6, 44], [0, 4, 34], [6, 11, 26]], [[0, 3, 20], [0, 6, 0], [0, 9, -8]], 42) },
  ];
  const shotsB = [
    { a: 13, b: 22.5, cam: path([[0, 2.2, 10], [0, 2.4, 2], [1.2, 2.6, -4]], [[0, 2.4, throneZ], [0, 2.3, throneZ], [0, 2.0, throneZ]], 36) },
    { a: 22.5, b: 27, cam: (u, s) => ({ pos: V(lerp(2.8, 2.2, ease.out(clamp(s / 0.4))), 1.85, lerp(throneZ + 5.5, throneZ + 3.6, ease.out(clamp(s / 0.4)))), look: V(1.4, 1.75, throneZ + 1.6), fov: lerp(36, 26, ease.out(clamp(s / 0.4))) }), ease: (u) => u },
    { a: 27, b: 43, cam: path([[-3.5, 1.8, throneZ + 7], [-2.6, 1.6, throneZ + 5], [-1.8, 1.5, throneZ + 4.2]], [[0.5, 1.4, throneZ + 1.2], [0.6, 1.3, throneZ + 1.2], [0.8, 1.4, throneZ + 1.4]], 36) },
    { a: 43, b: 56, cam: path([[-5, 3.6, 3.5], [-3.2, 2.6, 5.2], [-1.6, 2.0, 6.0]], [[0, 1.2, 9], [0, 1.3, 9], [0.4, 1.6, 8.6]], 38) },
    { a: 56, b: 70, cam: (u, s) => { const k = ease.inOut(clamp(s / 5)); const h = gr.head.getWorldPosition(new THREE.Vector3()).add(V(0, 0.12, 0)); const d = lerp(3.0, 1.2, k), sx = Math.sin(0.3), sz = Math.cos(0.3); return { pos: V(h.x + sx * d - 0.25 * (1 - k), h.y + lerp(0.25, 0.04, k), h.z + sz * d), look: h, fov: lerp(36, 26, k) }; }, ease: (u) => u },
  ];

  return {
    scene: A.scene, camera: A.camera,
    post: { bloom: 0.45, threshold: 0.88, vignette: 0.32, sat: 1.1, contrast: 1.04, tint: [1.03, 1.0, 0.95] },
    update(lt) {
      if (lt < 13) {
        A.tick(lt);
        guards.forEach((g, i) => { rest(g); g.armR.sh.rotation.x = -0.3; g.armR.el.rotation.x = -1.2; idle(g, lt + i, 0.4); });
        strollers.forEach((c, i) => { const a = lt * 0.05 + i * 0.8; at(c.root, Math.cos(a) * (7 + i % 3), 0, 18 + Math.sin(a) * (7 + i % 3), -a); rest(c); walk(c, lt * 3.4 + i, 0.6); });
        sunL.userData.focus(V(0, 0, 10), 40);
        runShots(shotsA, lt, A.camera);
        return { fade: ss(12.6, 13, lt) };
      }
      B.tick(lt);
      chans.forEach((ch) => ch.userData.flames.forEach((c, i) => (c.userData.fm.emissiveIntensity = 4 + Math.sin(lt * 10 + i) * 0.5)));
      // king
      rest(king);
      const council = lt >= 43 && lt < 56;
      if (!council && lt < 56) {
        const standing = lt >= 33 && lt < 43;
        at(king.root, 0, 0.75, throneZ + 0.25, 0);
        if (!standing) { king.hips.position.y = 0.52 + 0.9 * 0 + 0.0; king.hips.position.y = 0.55; king.legL.hip.rotation.x = -1.45; king.legR.hip.rotation.x = -1.45; king.legL.knee.rotation.x = 1.45; king.legR.knee.rotation.x = 1.45; king.armL.sh.rotation.x = -0.6; king.armR.sh.rotation.x = -0.6; king.armL.el.rotation.x = -0.4; king.armR.el.rotation.x = -0.4; }
        else { king.root.position.z = throneZ + 0.9; king.armR.sh.rotation.x = -0.9; king.armR.sh.rotation.z = -0.4; king.armR.el.rotation.x = -0.6; }
        setFace(king, { lid: 0.35, brow: 0.1, mouth: standing ? 'grin' : 'flat' });
        lookAtWorld(king, standing ? gr.head.getWorldPosition(new THREE.Vector3()) : V(0, 1.8, 5), 0.6);
      } else {
        at(king.root, 0, 0, 9 - 2.6 + 0.0, 0); king.root.position.z = 6.6; king.root.rotation.y = 0;
        king.hips.position.y = 0.55; king.legL.hip.rotation.x = -1.45; king.legR.hip.rotation.x = -1.45; king.legL.knee.rotation.x = 1.45; king.legR.knee.rotation.x = 1.45;
        king.armL.sh.rotation.x = -0.9; king.armR.sh.rotation.x = -0.9; king.armL.el.rotation.x = -0.5; king.armR.el.rotation.x = -0.5;
        const nod = ss(49.2, 49.6, lt) * (1 - ss(50.6, 51, lt)); king.head.rotation.y = 0.4 * nod; king.head.rotation.x = 0.15 * nod;
        setFace(king, { lid: 0.3, mouth: nod > 0.3 ? 'grin' : 'flat' });
      }
      // groom
      rest(gr); gr.props.towel.visible = false;
      if (lt < 27) { at(gr.root, 1.5, 0.75, throneZ + 1.5, -0.6); gr.armL.sh.rotation.x = -0.2; const sm = ss(22.6, 23.0, lt); setFace(gr, { mouth: sm > 0.5 ? 'grin' : 'smile', brow: -0.3 * sm, browY: sm, lid: 0.15 }); if (sm > 0) lookAtWorld(gr, B.camera.position, sm); idle(gr, lt); }
      else if (lt < 43) {
        const appr = ease.inOut(clamp((lt - 27) / 4));
        at(gr.root, lerp(3.4, 0.9, appr), 0.75, throneZ + lerp(3.8, 1.9, appr), lerp(-2.4, -2.4, appr) + Math.PI * 0);
        gr.root.rotation.y = lerp(-0.9, -2.6, appr) + Math.PI;
        if (lt < 31) walk(gr, lt * 4.5, 1 - appr);
        gr.props.towel.visible = true;
        const bow = ss(31, 32, lt) * (1 - ss(41, 42.5, lt));
        gr.chest.rotation.x = bow * 0.55; gr.armL.sh.rotation.x = -0.9 - bow * 0.3; gr.armL.el.rotation.x = -0.9; gr.armR.sh.rotation.x = -0.4 - bow * 0.4; gr.armR.sh.rotation.z = -0.3;
        setFace(gr, { mouth: 'smile', lid: 0.3, brow: -0.2 });
        if (lt > 39.3 && lt < 40.2) setFace(gr, { mouth: 'grin', lid: 0, brow: -0.4 });
      } else if (lt < 56) {
        at(gr.root, 0.55, 0, 6.15, 0.3);
        const lean = ss(48.4, 49.0, lt) * (1 - ss(50.6, 51.2, lt));
        gr.chest.rotation.x = lean * 0.45; gr.armR.sh.rotation.x = -1.4 * lean; gr.armR.el.rotation.x = -1.2 * lean; gr.armR.sh.rotation.z = 0.3 * lean;
        const chain = ss(52, 52.6, lt);
        gr.chest.children.forEach(() => {});
        setFace(gr, { mouth: lean > 0.3 ? 'o' : chain > 0.5 ? 'grin' : 'smile', lid: 0.2, brow: -0.2 });
        if (lt > 52) lookAtWorld(gr, B.camera.position, 0.5);
      } else {
        at(gr.root, 0.55, 0, 6.15, 0.3);
        const drop = ss(61.0, 61.3, lt);
        setFace(gr, { mouth: 'grin', lid: 0.35 - drop * 0.3, brow: drop * -0.9, browY: drop * 1.2, look: [0, 0] });
        lookAtWorld(gr, B.camera.position, 1);
        gr.head.rotation.z = 0.12 * drop;
        idle(gr, lt, 0.3);
      }
      // council
      councillors.forEach((c, i) => {
        rest(c); c.hips.position.y = 0.55; c.legL.hip.rotation.x = -1.45; c.legR.hip.rotation.x = -1.45; c.legL.knee.rotation.x = 1.45; c.legR.knee.rotation.x = 1.45;
        c.armL.sh.rotation.x = -1.0; c.armR.sh.rotation.x = -1.0; c.armL.el.rotation.x = -0.6; c.armR.el.rotation.x = -0.6 + Math.sin(lt * 2 + i) * 0.1;
        const glare = council && lt > 52 ? 1 : 0;
        setFace(c, { brow: glare ? 0.9 : 0, mouth: glare ? 'frown' : (Math.sin(lt * 3 + i * 2) > 0.6 ? 'o' : 'flat'), lid: glare ? 0.4 : 0.1 });
        if (council) lookAtWorld(c, glare ? gr.head.getWorldPosition(new THREE.Vector3()) : V(0, 1.2, 6.6), 0.7);
      });
      courtiers.forEach((c, i) => { rest(c); idle(c, lt + i); setFace(c, { mouth: lt > 23 && lt < 27 ? 'o' : 'flat', brow: lt > 23 && lt < 27 ? -0.6 : 0 }); });
      runShots(shotsB, lt, B.camera);
      if (lt > 61.2 && lt < 61.8) B.camera.position.add(V(Math.sin(lt * 90) * 0.012, Math.cos(lt * 75) * 0.012, 0));
      const fl = lt > 61.2 && lt < 61.45 ? 0.5 * (1 - (lt - 61.2) / 0.25) : lt > 22.95 && lt < 23.05 ? 0.25 : 0;
      return { scene: B.scene, camera: B.camera, flash: fl, fade: 1 - ss(13, 13.35, lt) + (lt > 42.6 && lt < 43.4 ? Math.sin(((lt - 42.6) / 0.8) * Math.PI) : 0), post: { bloom: 0.45, threshold: 0.93, exposure: 0.92, vignette: lt > 61.2 ? 0.6 : 0.38, tint: [1.06, 1.0, 0.92], sat: 1.12, letterbox: lt > 61.2 ? 0.1 * ss(61.2, 61.6, lt) : 0, contrast: lt > 61.2 ? 1.12 : 1.04 } };
    },
  };
}
