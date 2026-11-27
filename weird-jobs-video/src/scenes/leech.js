// SCENE 4 — THE LEECH COLLECTOR (2:55–3:55), local time 0..60
import * as THREE from 'three';
import { base, sun, hemi, runShots, path, V, room, ground, surround, P, FX, M, G, mesh, grp, at, rest, walk, idle, setFace, rng, clamp, ss, ease, lerp } from './common.js';
import * as C from './cast.js';
import { makeLeech, leechWiggle, makeSheep, makeBird, flap, lookAtWorld } from '../characters.js';

// Keep a leech inside a jar: circle within the inner radius minus half its length, tangent heading.
function inJar(l, jar, t, i, n) {
  const inr = jar.userData.inner; const half = 0.3 * l.scale.x / 2 + 0.012;
  const R = Math.max(0.01, inr.r - half - 0.006), a = t * (0.35 + i * 0.07) + (i / n) * Math.PI * 2;
  l.position.set(Math.cos(a) * R * 0.8, inr.y0 + 0.02 + ((i * 0.37 + Math.sin(t * 0.5 + i) * 0.15 + 0.15) % 1) * (inr.y1 - inr.y0 - 0.05), Math.sin(a) * R * 0.8);
  l.rotation.set(0, Math.atan2(-Math.sin(a), Math.cos(a)), 0);
  l.position.addScaledVector(new THREE.Vector3(0, 0, -half).applyEuler(l.rotation), 1); // centre the body on the path
  leechWiggle(l, t + i * 0.4, 0.8, 'swim');
}

export function leech(ctx) {
  // ===== Countryside =====
  const A = base(ctx, { fog: 0xc8dcea, fogDensity: 0.0026, env: 0.5 });
  const sk = FX.sky({ top: 0x3a78d0, mid: 0xc8dcea, bot: 0xc8dcea, sunDir: [0.5, 0.5, -0.7], sunCol: 0xfff4d8, sunSize: 1, glow: 0.6, clouds: 0.7 }); A.add(sk);
  const sunL = sun(A.scene, { color: 0xfff0d8, intensity: 3.4, dir: [0.6, 0.9, 0.5], size: 30 });
  hemi(A.scene, 0xa8ccff, 0x5a6a3a, 1.1);
  A.add(surround({ seed: 4, inner: 45, grass: 0x8eaa6c, hillColor: 0x82a064, hillScale: 1.4, trees: 2600 }));
  A.add(ground(120, 120, 'grass', 30, 0x9ab878));
  // pond
  const pondR = 9;
  const bank = mesh(new THREE.RingGeometry(pondR - 0.2, pondR + 1.2, 48), M(0x6a5a3a, { tex: ['dirt', 4, 4] }), 0, 0.03, 0, { rx: -Math.PI / 2, cast: false }); A.add(bank);
  const bed = mesh(new THREE.CircleGeometry(pondR, 48), M(0x3a3a24, { tex: ['soil', 4, 4] }), 0, -1.2, 0, { rx: -Math.PI / 2, cast: false }); A.add(bed);
  const wall = mesh(new THREE.CylinderGeometry(pondR, pondR * 0.85, 1.2, 48, 1, true), M(0x4a3e28, { tex: ['soil', 8, 1], side: THREE.BackSide }), 0, -0.6, 0, { cast: false }); A.add(wall);
  const wat = FX.water(pondR * 2, pondR * 2, { color: 0x24443c, opacity: 0.96, rep: 3, rep2: 3 }); wat.geometry = new THREE.CircleGeometry(pondR, 48); wat.position.y = 0.04; A.add(wat); A.reg(wat);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + Math.sin(i) * 0.1; if (a > 1.0 && a < 2.0) continue; const rd = P.reeds(i + 3, 18, 1.6); rd.position.set(Math.cos(a) * (pondR - 0.3), -0.3, Math.sin(a) * (pondR - 0.3)); A.add(rd); }
  for (let i = 0; i < 9; i++) { const pad = mesh(G('circle', 0.35, 14, 0, Math.PI * 1.8), M(0x4a7a30, { rough: 0.6 }), Math.cos(i * 2.4) * 5, -0.1, Math.sin(i * 2.4) * 5 + 1, { rx: -Math.PI / 2, rz: i, cast: false }); A.add(pad); }
  const r = rng(12);
  for (let i = 0; i < 18; i++) { const t = P.tree(i * 31 + 7, 1.1 + r() * 0.6, r() > 0.8 ? 'pine' : 'round'); const a = r() * Math.PI * 2, d = 16 + r() * 28; t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 8); A.add(t); }
  for (let i = 0, n = 0; i < 40 && n < 10; i++) { const x = (r() - 0.5) * 60, z = (r() - 0.5) * 50; if (Math.hypot(x, z) < pondR + 5) continue; n++; const f = P.flowers(i, 60, 7); f.position.set(x, 0, z); A.add(f); }
  for (let i = 0; i < 12; i++) { const rk = P.rock(i + 2, 0.4 + r() * 0.5); rk.position.set(Math.cos(i) * (pondR + 1.5), 0.1, Math.sin(i) * (pondR + 1.5)); A.add(rk); }
  const wm = P.windmill(); at(wm, -26, 0, -30, 0.5); A.add(wm);
  const sheep = []; for (let i = 0; i < 7; i++) { const sh = makeSheep(); at(sh, 18 + r() * 10, 0, -14 + r() * 10, r() * 6); A.add(sh); sheep.push(sh); }
  for (let i = 0; i < 4; i++) { const f = P.fence(6); at(f, 14 + i * 6, 0, -20, 0); A.add(f); }
  const cot = P.tudorHouse({ seed: 88, roof: 'thatch', floors: 1, w: 5 }); at(cot, -20, 0, -12, 0.7); A.add(cot);
  const butter = FX.particles({ count: 60, box: [30, 2, 30], center: [0, 1, 0], mode: 'firefly', color: 0xffe080, size: 0.12, seed: 21, speed: 2.5 }); A.add(butter); A.reg(butter);
  const birds = []; for (let i = 0; i < 6; i++) { const b = makeBird(0x3a3a40); b.scale.setScalar(1.6); A.add(b); birds.push(b); }
  // vegetable field + farmer
  const field = new THREE.Group(); field.add(mesh(G('box', 12, 0.1, 8), M(0x5a4030, { tex: ['soil', 4, 3] }), 0, 0.05, 0));
  for (let x = 0; x < 9; x++) for (let z = 0; z < 6; z++) { const cb = P.cabbage(); cb.position.set(-5 + x * 1.25, 0.1, -3 + z * 1.2); field.add(cb); }
  at(field, 18, 0, 6, 0.2); A.add(field);
  const farmer = C.everyman(); A.add(farmer.root);
  // collector
  const lc = C.leechCollector(); A.add(lc.root);
  // the collector's jar: real glass + water; leeches confined to its inner volume
  lc.props.jar.parent.remove(lc.props.jar); const cjar = P.leechJar(1.2); lc.armL.hand.add(cjar); cjar.position.set(0, -0.12, 0.06); lc.props.jar = cjar;
  const jarLeeches = []; for (let i = 0; i < 4; i++) { const l = makeLeech(); l.scale.setScalar(0.33); cjar.add(l); jarLeeches.push(l); }
  const legLeeches = []; for (let i = 0; i < 4; i++) { const l = makeLeech(); l.scale.setScalar(0.4); (i % 2 ? lc.legL : lc.legR).knee.add(l); l.position.set((i % 2 ? 1 : -1) * 0.02, -0.08 - i * 0.045, 0.064); l.rotation.set(Math.PI / 2 + 0.2, 0, (i % 2 ? 0.3 : -0.3)); legLeeches.push(l); }
  const ex = FX.textSprite('!', { color: '#ff5050', size: 140 }); A.add(ex);

  // ===== Doctor's room =====
  const D = base(ctx, { bg: 0x120c08, env: 0.3 });
  D.add(room(7, 5, 3.4, { wall: 'plaster', floor: 'planks', timber: true }));
  const sh1 = P.shelfWithJars(5, 2.4); at(sh1, -1.8, 0, -2.3); D.add(sh1);
  const sh2 = P.shelfWithJars(9, 2.0); at(sh2, 2.0, 0, -2.3); D.add(sh2);
  const desk = P.table(2.0, 1.0, 0.8); at(desk, 0.3, 0, -0.6); D.add(desk);
  for (let i = 0; i < 4; i++) { const bk = P.book([0x7a2020, 0x204a2a, 0x2a2a5a, 0x6a4a20][i]); bk.rotation.z = Math.PI / 2; bk.position.set(-0.4, 0.86 + i * 0.05, -0.8); D.add(bk); }
  const dj = P.leechJar(1.3); dj.position.set(0.5, 0.84, -0.6); D.add(dj);
  const djL = []; for (let i = 0; i < 5; i++) { const l = makeLeech(); l.scale.setScalar(0.33); dj.add(l); djL.push(l); }
  const bowl = mesh(lathe2(), M(0xe8e4dc, { rough: 0.3 }), -0.2, 0.84, -0.3); D.add(bowl);
  const cds = [P.candle(3), P.candle(3), P.candle(3)]; cds.forEach((c, i) => { c.position.set(-0.7 + i * 0.25, 0.84, -0.95); D.add(c); });
  const doc = C.doctor(); at(doc.root, 0.9, 0, -0.1, -0.9); D.add(doc.root);
  const patient = C.everyman(); at(patient.root, -0.5, 0, 0.3, 1.2); D.add(patient.root);
  const chair = P.stool(0.5); at(chair, -0.55, 0, 0.35); D.add(chair);
  const skull = mesh(G('sphere', 0.1, 14, 10), M(0xe8e0c8, { rough: 0.6 }), 1.2, 0.92, -0.9); D.add(skull);
  const warm = new THREE.PointLight(0xffb060, 12, 8, 1.6); warm.position.set(-0.4, 1.4, -0.7); warm.castShadow = true; warm.shadow.mapSize.set(1024, 1024); D.add(warm);
  hemi(D.scene, 0x6a5a4a, 0x1a1008, 0.5);
  const dwin = new THREE.SpotLight(0xd8e8ff, 30, 12, 0.5, 0.7, 1.4); dwin.position.set(-3.4, 2.6, 1); dwin.target.position.set(0, 0.8, -0.5); D.add(dwin); D.add(dwin.target);

  // ===== Underwater =====
  const U = base(ctx, { fog: 0x2e7468, fogDensity: 0.085, env: 0.35 });
  U.scene.background = new THREE.Color(0x2e7468);
  U.add(ground(80, 80, 'soil', 14, 0x7a6a4a));
  U.add(P.lakeBed(14, 9));
  const surf = mesh(G('plane', 80, 80), new THREE.MeshStandardMaterial({ color: 0x6ac0b0, emissive: 0x4a9a8a, emissiveIntensity: 0.6, side: THREE.BackSide, transparent: true, opacity: 0.9 }), 0, 5, 0, { rx: -Math.PI / 2, cast: false }); U.add(surf);
  const shafts = FX.lightShafts(8, { len: 6, spread: 12, opacity: 0.014, color: 0xbfffe8 }); shafts.scale.set(0.5, 1, 0.5); shafts.position.y = 2.4; U.add(shafts); U.reg(shafts);
  for (let i = 0; i < 14; i++) { const rk = P.mossyRock(i + 50, 0.3 + (i % 4) * 0.22); rk.position.set(Math.cos(i * 1.7) * (2 + i * 0.4), 0.05, Math.sin(i * 1.7) * (2 + i * 0.4) - 2); U.add(rk); }
  U.reg(U.add(P.eelgrass(70, 9, 3)));
  U.reg(U.add(P.pondweed(16, 8, 5, 'pondweed')));
  U.reg(U.add(P.pondweed(14, 8, 15, 'waterweed')));
  U.reg(U.add(P.lilies(12, 5, 8, 7)));
  U.reg(U.add(P.fishSchool(12, 11)));
  const swim = []; for (let i = 0; i < 7; i++) { const l = makeLeech(); l.scale.setScalar(0.85); U.add(l); swim.push(l); }
  const heroL = makeLeech(); heroL.scale.setScalar(1.25); U.add(heroL);
  const heroL2 = makeLeech(); heroL2.scale.setScalar(0.8); U.add(heroL2);
  const crawl = makeLeech(); crawl.scale.setScalar(0.8); crawl.position.set(0.6, 0.02, -0.2); crawl.rotation.y = 0.6; U.add(crawl);
  const bub = FX.particles({ count: 140, box: [8, 5, 8], center: [0, 0, -1], mode: 'rise', color: 0xe0fff8, size: 0.04, opacity: 0.55, seed: 6, speed: 0.4 }); U.add(bub); U.reg(bub);
  const motes = FX.particles({ count: 320, box: [10, 4, 10], center: [0, 2, -1], mode: 'drift', color: 0xbfe8c8, size: 0.02, opacity: 0.6, seed: 7 }); U.add(motes); U.reg(motes);
  const caust = new THREE.DirectionalLight(0xa8ffe8, 1.2); caust.position.set(1, 6, 2); U.add(caust);
  hemi(U.scene, 0x8ae8d8, 0x2a3a30, 1.4);

  const shotsA = [
    { a: 0, b: 10, cam: path([[-40, 18, 36], [-20, 8, 22], [-8, 3.2, 14]], [[0, 0, 0], [0, 0, 0], [0, 0.5, 2]], 40) },
    { a: 10, b: 13, cam: (u) => ({ pos: V(lerp(3.9, 3.5, u), 1.5, lerp(6.0, 5.2, u)), look: V(2.5, 1.25, 2.9), fov: 30 }) },
  ];
  const shotsD = [
    { a: 42, b: 48.5, cam: path([[4.6, 1.2, 6.6], [4.0, 0.8, 5.8]], [[2.4, 0.3, 3], [2.4, 0.2, 3]], 34) },
    { a: 48.5, b: 53, cam: (u, s) => s < 1.6 ? { pos: V(3.9, 1.35, 5.3), look: V(2.4, 1.3, 3.0), fov: 30 } : { pos: V(3.6, 0.6, 4.4), look: V(2.4, 0.15, 3.0), fov: 34 }, ease: (u) => u },
    { a: 53, b: 60, cam: path([[6, 2.2, 9], [10, 4.5, 14]], [[4, 1, 3], [10, 0.5, 3]], 38) },
  ];

  return {
    scene: A.scene, camera: A.camera,
    post: { bloom: 0.4, threshold: 0.9, vignette: 0.3, sat: 1.12, contrast: 1.03, tint: [1.0, 1.0, 0.98] },
    update(lt) {
      // ---------- doctor (13..27)
      if (lt >= 13 && lt < 27) {
        D.tick(lt); djL.forEach((l, i) => inJar(l, dj, lt, i, djL.length));
        cds.forEach((c, i) => (c.userData.fm.emissiveIntensity = 3 + Math.sin(lt * 11 + i) * 0.4));
        warm.intensity = 12 + Math.sin(lt * 9) * 0.8;
        rest(doc); doc.armR.sh.rotation.x = -0.9 - ss(17, 18, lt) * 0.3; doc.armR.el.rotation.x = -0.8; doc.chest.rotation.x = 0.15; lookAtWorld(doc, V(0.5, 0.95, -0.6), 0.8); setFace(doc, { lid: 0.25, brow: 0.3, mouth: 'flat' }); idle(doc, lt);
        rest(patient); patient.hips.position.y = 0.55; patient.legL.hip.rotation.x = -1.5; patient.legR.hip.rotation.x = -1.5; patient.legL.knee.rotation.x = 1.5; patient.legR.knee.rotation.x = 1.5;
        patient.armL.sh.rotation.x = -1.1; patient.armL.el.rotation.x = -0.2; setFace(patient, { brow: -0.7, mouth: 'frown', look: [1, -0.3] }); idle(patient, lt);
        const u = ease.inOut((lt - 13) / 14);
        D.camera.position.set(lerp(-2.4, 1.6, u), lerp(1.9, 1.5, u), lerp(3.6, 2.4, u)); D.camera.lookAt(lerp(-0.2, 0.4, u), 0.95, -0.6);
        if (D.camera.fov !== 38) { D.camera.fov = 38; D.camera.updateProjectionMatrix(); }
        return { scene: D.scene, camera: D.camera, fade: Math.max(1 - ss(13, 13.35, lt), ss(26.6, 27, lt)), post: { bloom: 0.7, threshold: 0.7, tint: [1.06, 0.98, 0.9], sat: 1.0 } };
      }
      // ---------- underwater (27..42)
      if (lt >= 27 && lt < 42) {
        U.tick(lt);
        swim.forEach((l, i) => { const a = lt * 0.25 + i * 0.9, R = 1.0 + i * 0.35; l.position.set(Math.cos(a) * R, 0.5 + Math.sin(a * 1.3 + i) * 0.3 + i * 0.14, Math.sin(a) * R - 1.5); l.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)); leechWiggle(l, lt + i * 0.37, 1.2, 'swim'); });
        leechWiggle(crawl, lt * 0.7, 1, 'inch'); crawl.position.set(0.6 + Math.sin(0.6) * ((lt * 0.04) % 0.6), 0.015, -0.2 + Math.cos(0.6) * ((lt * 0.04) % 0.6));
        let pos, look;
        if (lt < 35) { const u = ease.inOut(clamp((lt - 27) / 8)); pos = lt < 28.2 ? V(0, lerp(7, 4.4, ease.out((lt - 27) / 1.2)), 4) : V(Math.sin(u * 1.2) * 3.0, lerp(3.4, 1.4, u), lerp(4, 2.8, u)); look = V(0, lerp(1.6, 0.9, u), -1.4); }
        else { const u = ease.inOut(clamp((lt - 35) / 7)); pos = V(lerp(1.2, 0.4, u), lerp(1.0, 0.7, u), lerp(2.4, 1.6, u)); look = V(lerp(0.2, -0.2, u), 0.75, 0.2); }
        U.camera.position.copy(pos); U.camera.lookAt(look);
        // hero leeches: swim right across the close shot with a clear body wave; second one crosses behind
        const hk = clamp((lt - 35) / 7);
        heroL.position.set(lerp(1.4, -1.2, hk), 0.8 + Math.sin(lt * 1.3) * 0.05, 0.85); heroL.rotation.y = -Math.PI / 2; leechWiggle(heroL, lt * 1.1, 1.3, 'swim');
        heroL2.position.set(lerp(-1.8, 1.6, clamp((lt - 36) / 6)), 0.6, -0.5); heroL2.rotation.y = Math.PI / 2; leechWiggle(heroL2, lt * 1.1 + 0.5, 1.2, 'swim');
        heroL.visible = heroL2.visible = lt >= 35;
        if (U.camera.fov !== 42) { U.camera.fov = 42; U.camera.updateProjectionMatrix(); }
        return { scene: U.scene, camera: U.camera, fade: Math.max(1 - ss(27, 27.2, lt), ss(41.6, 42, lt)), flash: lt > 27 && lt < 27.25 ? 0.4 : 0, post: { bloom: 0.8, threshold: 0.6, vignette: 0.55, tint: [0.85, 1.05, 1.02], sat: 1.05 } };
      }
      // ---------- countryside
      A.tick(lt); sk.userData.u.time.value = lt;
      wm.userData.blades.rotation.z = lt * 0.6;
      birds.forEach((b, i) => { const a = lt * 0.15 + i; b.position.set(Math.cos(a) * 30, 14 + i, Math.sin(a) * 30 - 10); b.rotation.y = -a; flap(b, lt + i); });
      sheep.forEach((s, i) => { s.rotation.y += 0; s.children[9].position.y = 0.5 + Math.sin(lt * 2 + i) * 0.03; });
      rest(farmer); at(farmer.root, 14, 0, 4.5, 0.6); farmer.chest.rotation.x = 0.5 + Math.sin(lt * 2) * 0.15; farmer.armR.sh.rotation.x = -1.2 + Math.sin(lt * 2) * 0.4; setFace(farmer, { mouth: 'smile' });
      jarLeeches.forEach((l, i) => inJar(l, cjar, lt, i, jarLeeches.length));
      legLeeches.forEach((l, i) => { l.visible = lt > 44 + i * 0.9 && lt < 50 + i; leechWiggle(l, lt * 0.6 + i, 0.5, 'inch'); });
      rest(lc);
      if (lt < 13) {
        at(lc.root, 2.4, 0, 2.9, -0.3);
        lc.armL.sh.rotation.x = -0.75; lc.armL.sh.rotation.z = 0.35; lc.armL.el.rotation.x = -0.9; lc.armR.sh.rotation.x = -0.1; idle(lc, lt);
        setFace(lc, { mouth: 'grin', lid: 0.1 }); lookAtWorld(lc, V(2.6, 1.1, 3.6), 0.6);
      } else {
        const wade = lt < 53;
        at(lc.root, 2.4, wade ? -0.3 : 0, wade ? 3.0 : 3.2, wade ? -0.4 + Math.sin(lt * 0.3) * 0.3 : -0.2);
        if (wade) { walk(lc, lt * 2.2, lt < 48 ? 0.35 : 0); lc.chest.rotation.x = 0.25; lc.armR.sh.rotation.x = -0.8; lc.armL.sh.rotation.x = -0.5; }
        const shock = ss(48.6, 48.8, lt) * (1 - ss(50, 50.5, lt));
        if (lt > 50 && lt < 53) { lc.chest.rotation.x = 0.8; lc.armR.sh.rotation.x = -1.6; lc.armR.el.rotation.x = -0.5; lc.head.rotation.x = 0.5; }
        if (lt >= 53) { lc.armL.sh.rotation.x = -2.8; lc.armL.el.rotation.x = -0.3; lc.chest.rotation.x = -0.1; setFace(lc, { mouth: 'grin', lid: 0.2, brow: -0.2 }); lookAtWorld(lc, A.camera.position, 0.7); }
        else setFace(lc, { lid: shock ? 0 : 0.15, brow: shock * -0.9, browY: shock, mouth: shock > 0.3 ? 'o' : 'flat', look: shock ? [0, -1] : [0, 0] });
        if (shock > 0) { lc.head.rotation.x = 0.3; }
        ex.visible = shock > 0.05; ex.position.set(2.4, 2.35 + shock * 0.1, 3.0); ex.material.opacity = shock;
      }
      if (lt < 13) ex.visible = lt > 11.2 && lt < 12.8, ex.position.set(2.7, 1.6, 3.0);
      sunL.userData.focus(V(2, 0, 3), lt < 10 ? 30 : 8);
      runShots(lt < 13 ? shotsA : shotsD, lt, A.camera);
      return { fade: lt >= 42 ? 1 - ss(42, 42.35, lt) : 0 };
    },
  };
}

function lathe2() { return new THREE.LatheGeometry([[0.001, 0], [0.12, 0.01], [0.18, 0.08], [0.2, 0.09]].map(([a, b]) => new THREE.Vector2(a, b)), 20); }
