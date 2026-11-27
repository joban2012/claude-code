// SCENE 1 — INTRODUCTION (0:00–0:50)
import * as THREE from 'three';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { base, sun, hemi, runShots, path, V, medievalTown, townsfolk, walker, victorianStreet, ground, P, FX, M, G, mesh, grp, at, rest, walk, idle, setFace, rng, clamp, ss, ease, lerp } from './common.js';
import * as C from './cast.js';
import { fonts } from './fonts.js';
import { softSprite } from '../textures.js';
import { flap, makeBird, lookAtWorld } from '../characters.js';

export function intro(ctx) {
  // ================= Town (morning) =================
  const A = base(ctx, { fog: 0xeccaa0, fogDensity: 0.0019, env: 0.45 });
  const sk = FX.sky({ top: 0x3a6ab8, mid: 0xeccaa0, bot: 0xeccaa0, sunDir: [1, 0.16, -0.7], sunCol: 0xffd09a, sunSize: 1.2, glow: 0.9, clouds: 0.55, cloudCol: 0xffeede });
  A.add(sk);
  const sunL = sun(A.scene, { color: 0xffd6a4, intensity: 3.6, dir: [1, 0.5, -0.7], size: 60, map: 2048 });
  hemi(A.scene, 0xa8c4f0, 0x6a5a40, 1.0);
  const town = medievalTown(1); A.add(town.group);
  town.chimneys.slice(0, 16).forEach((c, i) => A.reg(A.add(FX.smoke(c, { seed: i, height: 9, size: 1.1, opacity: 0.28, color: 0xd8d4d0, wind: 2.5 }))));
  // birds
  const birds = [];
  for (let i = 0; i < 12; i++) { const b = makeBird(0x2a2a30); b.scale.setScalar(2.2); A.add(b); birds.push(b); }
  // townsfolk walking loops
  const r = rng(77);
  for (let i = 0; i < 34; i++) {
    const tf = townsfolk(100 + i, 'tudor');
    const main = i % 2 === 0;
    const off = (r() - 0.5) * 4.5;
    const pts = main ? [[off, 0, -55], [off, 0, 50], [off + 1.2, 0, 50], [off + 1.2, 0, -55]] : [[-55, 0, 4 + off * 0.6], [55, 0, 4 + off * 0.6], [55, 0, 5 + off * 0.6], [-55, 0, 5 + off * 0.6]];
    A.reg(A.add(walker(tf, pts, 1.0 + r() * 0.4, r())));
  }
  // a few people standing at stalls
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; const tf = townsfolk(300 + i); at(tf.root, Math.cos(a) * 7.2, 0, Math.sin(a) * 7.2 + 4, -a + Math.PI / 2); A.add(tf.root); tf.root.userData.update = (t) => { rest(tf); tf.armR.sh.rotation.x = -0.6 + Math.sin(t * 2 + i) * 0.2; idle(tf, t + i); }; A.reg(tf.root); }
  // handcart with barrels
  const ct = P.cart(); at(ct, 3, 0, -20, 0.2); A.add(ct);
  for (let i = 0; i < 2; i++) { const b = P.barrel(0.8); b.position.set(-0.3 + i * 0.6, 0.65, -0.4); ct.add(b); }
  // hero
  const hero = C.everyman(); A.add(hero.root);

  const shotsA = [
    { a: 0, b: 6.5, cam: path([[105, 72, 150], [70, 48, 104], [32, 22, 52]], [[0, 0, -10], [-2, 2, -8], [-4, 3, -10]], 38), ease: (u) => ease.inOut(u) },
    { a: 6.5, b: 12.6, cam: (u, s) => ({ pos: V(-3.0, 1.55, lerp(-9.6, -7.2, ease.inOut(u))), look: V(-5.4, 1.35, -12.5 + clamp((s - 2.1) / 3.4) * 2.6), fov: 32, shake: 0.015 }), ease: (u) => u },
  ];
  const shotsD = [
    { a: 25, b: 38, cam: path([[6, 1.6, 20], [14, 6, 26], [34, 20, 40], [58, 38, 30]], [[0, 1.5, 4], [0, 2, 2], [0, 2, -4], [0, 0, -14]], 40) },
  ];

  // ================= Montage glimpses =================
  const Mg = base(ctx, { fog: 0x0e1830, fogDensity: 0.06, env: 0.15 });
  const back = new THREE.DirectionalLight(0xffffff, 4); back.position.set(0, 4, -10); Mg.scene.add(back);
  const key = new THREE.DirectionalLight(0xffffff, 0.35); key.position.set(3, 3, 6); Mg.scene.add(key);
  const mpl = new THREE.PointLight(0xffa040, 6, 6, 2); Mg.scene.add(mpl);
  const mhemi = hemi(Mg.scene, 0x8899bb, 0x222222, 0.3);
  const backdrop = mesh(G('plane', 80, 40), new THREE.MeshBasicMaterial({ color: 0x334466, fog: false }), 0, 10, -14, { cast: false, receive: false });
  Mg.add(backdrop);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite(), color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
  glow.position.set(0, 2.2, -12); glow.scale.setScalar(14); Mg.add(glow);
  const gl = []; // glimpse groups
  const mk = (fogC, bdC, glowC, backC, pl) => { const g = new THREE.Group(); g.visible = false; Mg.add(g); gl.push({ g, fogC, bdC, glowC, backC, pl }); return g; };
  // 1 gong
  {
    const g = mk(0x0c1630, 0x1a2a55, 0xc8d8ff, 0x9ab0ff, [0.35, 1.0, 0.4, 0xffa040, 5]);
    g.add(ground(30, 30, 'cobble', 8, 0x6a7a9a));
    const h = P.tudorHouse({ seed: 5, floors: 2 }); at(h, -3, 0, -6, 0.3); g.add(h);
    const gf = C.gongFarmer(); g.add(gf.root); g.userData.rig = gf; g.userData.act = (s) => { at(gf.root, -1.2 + s * 0.8, 0, 0, Math.PI / 2); rest(gf); walk(gf, s * 6, 0.8, { heavy: 0.5 }); gf.armR.sh.rotation.x = -2.6; gf.armR.el.rotation.x = -0.6; gf.armL.sh.rotation.x = -0.3; };
  }
  // 2 knocker
  {
    const g = mk(0x4a5868, 0x8090a0, 0xffe8c0, 0xc0d0e0, [1.2, 3.9, 1.0, 0xffc070, 6]);
    g.add(ground(30, 30, 'cobble', 8, 0x8a8a8a));
    const h = P.victorianHouse({ w: 6, seed: 9 }); at(h, 0, 0, -4.2, 0); g.add(h);
    const lp = P.gasLamp(true); at(lp, 1.6, 0, -0.6); g.add(lp);
    const k = C.knockerUp(); g.add(k.root); g.userData.act = (s) => { at(k.root, -0.6, 0, -0.3, Math.PI + 0.3); rest(k); k.armR.sh.rotation.x = -2.9; k.armR.el.rotation.x = -0.2; k.props.pole.rotation.x = 0.0; k.armL.sh.rotation.x = -0.4; k.head.rotation.x = -0.4; k.armR.sh.rotation.z = -0.1 + Math.sin(s * 9) * 0.05; };
  }
  // 3 leech
  {
    const g = mk(0x5a7a5a, 0x9ab89a, 0xf0ffe0, 0xe0ffe0, [0, 2, 1, 0xfff0d0, 0]);
    g.add(ground(30, 30, 'dirt', 8, 0x6a7a4a, { y: -0.8 }));
    const w = FX.water(30, 30, { color: 0x3a5a48, opacity: 0.85 }); w.position.y = -0.15; g.add(w); g.userData.water = w;
    for (let i = 0; i < 6; i++) { const rd = P.reeds(i + 1, 25, 2.2); rd.position.set(-4 + i * 1.6, -0.4, -2 - (i % 2) * 1.5); g.add(rd); }
    const lc = C.leechCollector(); g.add(lc.root); g.userData.act = (s) => { at(lc.root, 0.2, -0.55, 0, 0.4); rest(lc); lc.armL.sh.rotation.x = -0.9; lc.armL.el.rotation.x = -0.8; lc.chest.rotation.x = 0.25; lc.head.rotation.x = 0.4; walk(lc, s * 3, 0.3); };
  }
  // 4 groom
  {
    const g = mk(0x2a1a10, 0x6a4a20, 0xffd890, 0xffc870, [0, 3.2, -1.5, 0xffc060, 8]);
    g.add(ground(30, 30, 'marble', 4, 0xffffff));
    for (let i = -2; i <= 2; i++) { g.add(mesh(G('cyl', 0.35, 0.4, 7, 16), M(0xd8cbb0, { tex: ['marble', 1, 2] }), i * 2.6, 3.5, -4)); }
    const ch = P.chandelier(8, 0.8, 4); ch.position.set(0, 3.6, -1.5); g.add(ch);
    const gr = C.groom(); g.add(gr.root); g.userData.act = (s) => { at(gr.root, 0, 0, 0, -0.5); rest(gr); gr.props.towel.visible = true; gr.chest.rotation.x = 0.5 * ss(0, 0.8, s); gr.head.rotation.x = 0.3; gr.armL.sh.rotation.x = -0.9; gr.armL.el.rotation.x = -0.9; gr.armR.sh.rotation.x = 0.3; gr.armR.sh.rotation.z = -0.5; };
  }
  // 5 turnspit
  {
    const g = mk(0x2a1206, 0x8a3a10, 0xffa050, 0xff8a30, [0, 0.6, -2.5, 0xff8a3a, 30]);
    g.add(ground(30, 30, 'stone', 6, 0x8a7a6a));
    g.add(mesh(G('box', 5, 4, 0.6), M(0x6a5a4a, { tex: ['stone', 2, 2] }), 0, 2, -3.4));
    const f = FX.fire({ width: 1.4, light: false, embers: 30 }); f.position.set(0, 0.1, -2.6); g.add(f); g.userData.fire = f;
    g.add(mesh(G('cyl', 0.03, 0.03, 3, 8), M(0x333333, { metal: 1, rough: 0.4 }), 0, 1.1, -2.6, { rz: Math.PI / 2 }));
    const meat = mesh(G('sphere', 0.35, 16, 12), M(0x8a3a1a, { rough: 0.4 }), 0, 1.1, -2.6, { s: [1.6, 1, 1] }); g.add(meat); g.userData.meat = meat;
    const b = C.turnspitBoy(); g.add(b.root); g.userData.act = (s) => { at(b.root, 1.6, 0, -1.9, -Math.PI / 2 - 0.2); rest(b); const a = s * 5; b.armR.sh.rotation.x = -1.2 + Math.sin(a) * 0.5; b.armR.el.rotation.x = -0.6 + Math.cos(a) * 0.3; b.armL.sh.rotation.x = -1.0 + Math.sin(a) * 0.5; b.chest.rotation.x = 0.2; meat.rotation.x = a; };
  }
  // 6 pure finder
  {
    const g = mk(0x6a5a44, 0xb0a080, 0xfff0d0, 0xffe0b0, [0, 2, 1, 0xfff0d0, 0]);
    g.add(ground(30, 30, 'cobble', 8, 0x9a9080));
    const h = P.victorianHouse({ w: 7, seed: 31 }); at(h, 0, 0, -5, 0); g.add(h);
    const pf = C.pureFinder(); g.add(pf.root); g.userData.act = (s) => { at(pf.root, 0, 0, -0.4, 0.6); rest(pf); pf.chest.rotation.x = 0.7; pf.hips.position.y = 0.84; pf.armR.sh.rotation.x = -1.2 + Math.sin(s * 4) * 0.15; pf.armL.sh.rotation.x = -0.5; pf.legL.hip.rotation.x = -0.5; pf.legL.knee.rotation.x = 0.6; };
  }
  // 7 lamplighter
  {
    const g = mk(0x3a2a55, 0x9a6a9a, 0xffc0a0, 0xffb0c0, [0.6, 3.9, -0.2, 0xffc070, 0]);
    g.add(ground(30, 30, 'cobble', 8, 0x8a8090));
    const lp = P.gasLamp(false); at(lp, 0.6, 0, -0.2); g.add(lp); g.userData.lamp = lp;
    const h = P.victorianHouse({ w: 6, seed: 12 }); at(h, -2, 0, -6, 0); g.add(h);
    const l = C.lamplighter(); g.add(l.root); g.userData.act = (s) => { at(l.root, -0.4, 0, 0.5, Math.PI - 0.6); rest(l); l.armR.sh.rotation.x = -2.5; l.armR.el.rotation.x = -0.1; l.head.rotation.x = -0.5; l.props.pole.rotation.z = -0.25; const on = ss(1.0, 1.25, s); lp.userData.glass.emissiveIntensity = on * 6; g.userData.lampOn = on; };
  }
  const mStarts = [12.6, 14.3, 16.0, 17.7, 19.4, 21.1, 22.8, 25.0];

  // ================= Title =================
  const T = base(ctx, { bg: 0x050407, env: 0.6 });
  T.scene.fog = new THREE.FogExp2(0x050407, 0.035);
  const floor = mesh(G('plane', 80, 80), M(0x141018, { rough: 0.22, metal: 0.6 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false }); T.add(floor);
  const goldM = new THREE.MeshStandardMaterial({ color: 0xf0c060, metalness: 1, roughness: 0.22, envMapIntensity: 1.6 });
  const goldDark = new THREE.MeshStandardMaterial({ color: 0xd8a848, metalness: 1, roughness: 0.3 });
  const txt = (s, size, depth) => { const g = new TextGeometry(s, { font: fonts.optimer, size, depth, curveSegments: 10, bevelEnabled: true, bevelThickness: depth * 0.12, bevelSize: size * 0.025, bevelSegments: 4 }); g.computeBoundingBox(); const bb = g.boundingBox; g.translate(-(bb.max.x + bb.min.x) / 2, 0, -depth / 2); return g; };
  const seven = mesh(txt('7', 3.4, 0.9), goldM, 0, 0, 0); T.add(seven);
  const line1 = mesh(txt('WEIRDEST JOBS', 0.82, 0.3), goldM, 0, 0, 0); T.add(line1);
  const line2 = mesh(txt('THAT ACTUALLY EXISTED', 0.36, 0.12), goldDark, 0, 0, 0); T.add(line2);
  const tKey = new THREE.SpotLight(0xfff0d8, 220, 40, 0.5, 0.6, 1.6); tKey.position.set(4, 9, 8); tKey.target.position.set(0, 1.5, 0); tKey.castShadow = true; tKey.shadow.mapSize.set(2048, 2048); T.add(tKey); T.add(tKey.target);
  const sweep = new THREE.PointLight(0xffe8b0, 0, 8, 1.5); T.add(sweep);
  const rim = new THREE.DirectionalLight(0x8090ff, 1.4); rim.position.set(-3, 5, -10); T.add(rim);
  T.add(new THREE.AmbientLight(0x30283a, 0.6));
  const spot4 = new THREE.SpotLight(0xffe0a0, 0, 30, 0.22, 0.4, 1.2); spot4.castShadow = true; T.add(spot4); T.add(spot4.target);
  const dust = FX.particles({ count: 260, box: [18, 8, 10], center: [0, 4, -2], mode: 'drift', color: 0xffd890, size: 0.05, opacity: 0.8, additive: true, seed: 8 }); T.add(dust); T.reg(dust);
  const burst = FX.particles({ count: 120, box: [6, 3, 3], center: [0, 0, 0.5], mode: 'rise', color: 0xd8c8b0, size: 0.12, opacity: 0.5, seed: 4, speed: 0.6 }); T.add(burst); T.reg(burst);
  // seven silhouettes on pedestals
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

  let gi = -1;
  return {
    scene: A.scene, camera: A.camera,
    post: { bloom: 0.45, threshold: 0.88, vignette: 0.32, sat: 1.08, contrast: 1.04, tint: [1.02, 1.0, 0.97] },
    update(lt) {
      // ---- town
      if (lt < 12.6 || (lt >= 25 && lt < 38)) {
        P.WIN.warm.emissiveIntensity = 0; P.WIN.cool.emissiveIntensity = 0;
        A.tick(lt); sk.userData.u.time.value = lt;
        birds.forEach((b, i) => { const ph = lt * 0.06 + i * 0.013; b.position.set(-80 + ((ph * 900 + i * 7) % 200), 26 + Math.sin(i * 2.3) * 4 + Math.sin(lt + i) * 0.6, -10 + (i % 4) * 4 - lt * 0.6); b.rotation.y = Math.PI / 2; flap(b, lt + i * 0.3); });
        // hero
        rest(hero);
        if (lt < 8.6) {
          at(hero.root, -5.4, 0, -14, 0);
          const st = ss(6.5, 7.2, lt) * (1 - ss(8.0, 8.6, lt));
          hero.armL.sh.rotation.z = 0.12 + st * 2.6; hero.armR.sh.rotation.z = -0.12 - st * 2.6; hero.armL.el.rotation.z = st * 0.6; hero.armR.el.rotation.z = -st * 0.6;
          hero.chest.rotation.x = -st * 0.2; hero.head.rotation.x = -st * 0.3;
          setFace(hero, { lid: st * 0.9, mouth: st > 0.4 ? 'o' : 'smile', brow: 0 });
        } else if (lt < 12.0) {
          const s = lt - 8.6; at(hero.root, -5.4, 0, -14 + s * 0.78, 0);
          walk(hero, s * 5.2, 0.85); setFace(hero, { mouth: 'smile', lid: 0.1 }); idle(hero, lt);
        } else {
          at(hero.root, -5.4, 0, -14 + 3.4 * 0.78, 0);
          const k = ss(12.0, 12.25, lt);
          hero.head.rotation.z = 0.25 * k; hero.head.rotation.x = -0.1 * k;
          setFace(hero, { mouth: 'flat', brow: -0.6 * k, browY: 0.6 * k, look: [0, 0] });
          hero.armR.sh.rotation.x = -0.6 * k; hero.armR.el.rotation.x = -1.6 * k;
        }
        const sh = lt < 12.6 ? shotsA : shotsD;
        const c = runShots(sh, lt, A.camera);
        sunL.userData.focus(lt < 6.5 ? V(0, 0, -10) : lt < 12.6 ? V(-5, 0, -11) : V(0, 0, 0), lt < 6.5 ? 70 : lt < 12.6 ? 14 : 55);
        return { scene: A.scene, camera: A.camera, flash: lt > 12.0 && lt < 12.08 ? 0.25 : 0 };
      }
      // ---- montage
      if (lt < 25) {
        let k = 0; while (k < 6 && lt >= mStarts[k + 1]) k++;
        const s = lt - mStarts[k], dur = mStarts[k + 1] - mStarts[k];
        gl.forEach((x, i) => (x.g.visible = i === k));
        const G0 = gl[k];
        Mg.scene.fog.color.setHex(G0.fogC); Mg.scene.background.setHex(G0.fogC);
        backdrop.material.color.setHex(G0.bdC); glow.material.color.setHex(G0.glowC); back.color.setHex(G0.backC);
        const [px, py, pz, pc, pi] = G0.pl; mpl.position.set(px, py, pz); mpl.color.setHex(pc); mpl.intensity = pi;
        if (k === 6) mpl.intensity = 10 * (G0.g.userData.lampOn ?? 0);
        G0.g.userData.act?.(s);
        G0.g.userData.water?.userData.update(lt);
        G0.g.userData.fire?.userData.update(lt);
        if (k === 0) mpl.position.set(G0.g.children[2].position.x + 0.3, 0.9, 0.3);
        const push = ease.inOut(clamp(s / dur));
        Mg.camera.position.set(lerp(-0.9, 0.9, push), 1.4 + (k === 2 ? -0.3 : 0), lerp(6.0, 4.7, push));
        Mg.camera.lookAt(0, 1.5 + (k === 1 || k === 6 ? 0.6 : 0) + (k === 2 ? -0.4 : 0), 0);
        if (Mg.camera.fov !== 34) { Mg.camera.fov = 34; Mg.camera.updateProjectionMatrix(); }
        const flash = s < 0.08 ? 0.35 * (1 - s / 0.08) : 0;
        return { scene: Mg.scene, camera: Mg.camera, flash, post: { bloom: 0.7, threshold: 0.7, vignette: 0.5, contrast: 1.12 } };
      }
      // ---- title
      T.tick(lt);
      const hitK = ease.outBack(clamp((lt - 38.6) / 0.5));
      seven.position.set(0, lerp(9, 2.15, clamp((lt - 38.6) / 0.4) ** 2) , 0); seven.scale.setScalar(lt < 38.6 ? 0.001 : 0.9 + 0.1 * hitK);
      seven.rotation.y = Math.sin(lt * 0.4) * 0.12;
      const l1 = ease.out(clamp((lt - 39.6) / 0.9)); line1.position.set(0, lerp(0.2, 1.05, l1), 0.9); line1.scale.setScalar(Math.max(0.001, l1));
      const l2 = ease.out(clamp((lt - 40.6) / 0.9)); line2.position.set(0, lerp(0.1, 0.45, l2), 1.0); line2.scale.setScalar(Math.max(0.001, l2));
      seven.position.x = -0.0; line1.position.z = 1.2;
      // light sweep across text
      const sw = clamp((lt - 40.2) / 1.6);
      sweep.position.set(lerp(-6, 6, sw), 2.4, 2.2); sweep.intensity = Math.sin(sw * Math.PI) * 40;
      burst.visible = lt > 38.95 && lt < 43; burst.material.opacity = 0.5 * (1 - clamp((lt - 39) / 3));
      // silhouettes: rim lit; #4 gets the spotlight
      const s4 = ss(45.0, 45.25, lt) * (1 - ss(47.4, 47.8, lt));
      const tgt = sils[3].holder.position;
      spot4.position.set(tgt.x, 9, tgt.z + 3); spot4.target.position.set(tgt.x, 1.2, tgt.z); spot4.intensity = 400 * s4;
      if (s4 > 0.01 && sils[3].orig) { sils[3].orig.forEach(([o, m]) => (o.material = m)); } else sils[3].orig.forEach(([o]) => (o.material = silM));
      sils.forEach((x, i) => { rest(x.rig); idle(x.rig, lt + i); if (i === 3) { x.rig.props.towel.visible = true; x.rig.armL.sh.rotation.x = -0.9; x.rig.armL.el.rotation.x = -0.9; x.rig.chest.rotation.x = 0.15; } if (i === 1) { x.rig.armR.sh.rotation.x = -0.3; } if (i === 6) x.rig.armR.sh.rotation.x = -0.5; });
      q.visible = s4 > 0.01; q.position.set(tgt.x, 3.4 + Math.sin(lt * 4) * 0.05, tgt.z); q.material.opacity = s4; q.scale.set(1.4 * 1.6 * s4, 1.4 * s4, 1);
      tKey.intensity = 220 * ss(38.6, 39.0, lt) * (1 - s4 * 0.75);
      runShots(shotsE, lt, T.camera);
      const shakeAmt = Math.max(0, 1 - (lt - 38.95) / 0.5) * (lt > 38.95 ? 1 : 0);
      if (shakeAmt > 0) T.camera.position.add(V(Math.sin(lt * 90) * 0.06 * shakeAmt, Math.cos(lt * 77) * 0.06 * shakeAmt, 0));
      return { scene: T.scene, camera: T.camera, flash: lt > 38.95 && lt < 39.15 ? 0.5 * (1 - (lt - 38.95) / 0.2) : 0, fade: (1 - ss(38.0, 38.6, lt)) * 0.0 + ss(49.5, 50, lt), post: { bloom: 0.9, threshold: 0.6, radius: 0.6, vignette: 0.55, contrast: 1.1, sat: 1.1 } };
    },
  };
}
