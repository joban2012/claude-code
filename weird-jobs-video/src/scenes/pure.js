// SCENE 7 — THE PURE FINDER (6:05–7:05), local time 0..60
import * as THREE from 'three';
import { tex, base, sun, hemi, runShots, path, V, victorianStreet, townsfolk, walker, room, P, FX, M, G, mesh, grp, at, rest, walk, idle, setFace, rng, clamp, ss, ease, lerp } from './common.js';
import * as C from './cast.js';
import { lookAtWorld, makeHorse, horseWalk, makeDog, dogRun } from '../characters.js';

function boot() {
  const g = new THREE.Group();
  const lm = M(0x5a3a22, { tex: ['leather', 1, 1], rough: 0.4, physical: true, clearcoat: 0.5 });
  g.add(mesh(G('cyl', 0.13, 0.12, 0.5, 24), lm, 0, 0.42, 0));
  g.add(mesh(G('torus', 0.13, 0.015, 8, 24), M(0x4a2410, { rough: 0.4 }), 0, 0.67, 0, { rx: Math.PI / 2 }));
  g.add(mesh(G('cap', 0.11, 0.22, 8, 16), lm, 0, 0.1, 0.12, { rx: Math.PI / 2, s: [1, 0.8, 1] }));
  g.add(mesh(G('box', 0.22, 0.04, 0.5), M(0x2a1608, { rough: 0.6 }), 0, 0.02, 0.1));
  g.add(mesh(G('box', 0.2, 0.08, 0.1), M(0x2a1608, { rough: 0.6 }), 0, 0.04, -0.1));
  for (let i = 0; i < 5; i++) g.add(mesh(G('torus', 0.02, 0.005, 6, 10), M(0xd8b060, { metal: 1, rough: 0.3 }), 0, 0.25 + i * 0.08, 0.125, { cast: false }));
  return g;
}

export function pure(ctx) {
  // ===== Market street =====
  const A = base(ctx, { fog: 0xc8bca8, fogDensity: 0.012, env: 0.4 });
  const sk = FX.sky({ top: 0x7a90a8, mid: 0xc8bca8, bot: 0xc8bca8, sunDir: [0.3, 0.5, 0.8], sunCol: 0xfff0d8, glow: 0.4, clouds: 0.8, cloudCol: 0xe8e4dc }); A.add(sk);
  const sunL = sun(A.scene, { color: 0xfff0dc, intensity: 2.6, dir: [0.4, 1, 0.6], size: 22 });
  hemi(A.scene, 0xc8d4e8, 0x5a4a3a, 1.1);
  const st = victorianStreet(5, { len: 80 }); A.add(st.group);
  st.lamps.forEach((l) => (l.userData.glass.emissiveIntensity = 0));
  const r = rng(31);
  const stallCols = [0xc02a2a, 0x2a5aa0, 0xd8a030, 0x3a8a4a, 0x7a3a8a];
  for (let i = 0; i < 14; i++) { const s = P.stall(stallCols[i % 5], i + 11); const side = i % 2 ? 1 : -1; at(s, -36 + i * 5.2, 0.22, side * 5.4, side > 0 ? Math.PI : 0); s.scale.setScalar(0.9); A.add(s); }
  for (let i = 0; i < 16; i++) { const p = r() > 0.5 ? P.crate(0.8) : P.sack(); p.position.set(-36 + r() * 72, 0.22, (r() > 0.5 ? 1 : -1) * (4.2 + r() * 0.6)); A.add(p); }
  for (let i = 0; i < 30; i++) { const tf = townsfolk(500 + i, 'victorian'); const off = (r() - 0.5) * 5; A.reg(A.add(walker(tf, [[-40, 0, off], [40, 0, off], [40, 0, off + 0.8], [-40, 0, off + 0.8]], 1.0 + r() * 0.3, r()))); }
  const shoppers = []; for (let i = 0; i < 8; i++) { const tf = townsfolk(600 + i, 'victorian'); const side = i % 2 ? 1 : -1; at(tf.root, -30 + i * 8, 0, side * 3.9, side > 0 ? 0 : Math.PI); A.add(tf.root); shoppers.push(tf); }
  const horse = makeHorse(); A.add(horse);
  const hc = P.cart(); horse.add(hc); hc.position.set(0, 0, -2.4);
  const strayDog = makeDog({ fur: 0x8a7a6a, fur2: 0xd8ccbc, ear: 0x4a3a2a }); A.add(strayDog.root);
  const pigeons = []; for (let i = 0; i < 10; i++) { const p = grp(mesh(G('sphere', 0.08, 10, 8), M(0x7a7a84, { rough: 0.7 }), 0, 0.08, 0, { s: [0.9, 0.9, 1.4] }), mesh(G('sphere', 0.045, 8, 6), M(0x5a6a7a), 0, 0.15, 0.08)); A.add(p); pigeons.push(p); }
  const pf = C.pureFinder(); A.add(pf.root);
  const blobs = []; for (let i = 0; i < 3; i++) { const b = mesh(G('sphere', 0.05, 10, 8), M(0x4a2e14, { rough: 0.4 }), 0, 0.03, 0, { s: [1.3, 0.6, 1] }); A.add(b); blobs.push(b); }
  const gent = townsfolk(42, 'victorian'); A.add(gent.root);
  const qm = FX.textSprite('?', { color: '#ffe8a0', size: 140 }); A.add(qm);

  // ===== Tannery =====
  const T = base(ctx, { bg: 0x1a140c, env: 0.35 });
  T.scene.fog = new THREE.FogExp2(0x3a2e20, 0.03);
  T.add(room(16, 12, 6, { wall: 'brick', floor: 'cobble', wallColor: 0xb8a090 }));
  T.add(mesh(G('plane', 16, 6), M(0xb8a090, { tex: ['brick', 6, 2] }), 0, 3, 6, { ry: Math.PI, cast: false }));
  const vats = [];
  const liq = [0x8a8a5a, 0x6a4a2a, 0xa08a6a, 0x5a3a20];
  for (let i = 0; i < 4; i++) { const v = grp(mesh(G('cyl', 0.9, 0.95, 0.7, 24, 1, true), M(0x6a5a4a, { tex: ['stone', 3, 0.5], side: THREE.DoubleSide }), 0, 0.35, 0), mesh(G('torus', 0.9, 0.08, 8, 28), M(0x5a4a3a, { tex: ['stone', 3, 0.3] }), 0, 0.7, 0, { rx: Math.PI / 2 }), mesh(G('circle', 0.88, 24), M(liq[i], { rough: 0.15 }), 0, 0.55, 0, { rx: -Math.PI / 2 })); at(v, -4.5 + i * 2.4, 0, -1.5); T.add(v); vats.push(v); }
  const hideShape = new THREE.Shape(); const hr = rng(4); for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, rr = 0.6 + hr() * 0.15 + (i % 4 === 0 ? 0.18 : 0); if (i === 0) hideShape.moveTo(Math.cos(a) * rr * 1.3, Math.sin(a) * rr); else hideShape.lineTo(Math.cos(a) * rr * 1.3, Math.sin(a) * rr); }
  const hideGeo = new THREE.ShapeGeometry(hideShape, 8);
  const racks = new THREE.Group();
  for (let k = 0; k < 3; k++) { racks.add(mesh(G('box', 5, 0.08, 0.08), M(0x5a3a22), 0, 3.0, k * 1.6)); for (let i = 0; i < 4; i++) { const h = mesh(hideGeo, M([0xc8a880, 0xa8885a, 0x8a5a30][k], { rough: 0.8, side: THREE.DoubleSide, tex: ['leather', 1, 1] }), -1.8 + i * 1.2, 2.1, k * 1.6, { rz: Math.PI / 2, s: [0.9, 0.9, 1] }); racks.add(h); } }
  at(racks, 2, 0, 1.5, Math.PI / 2); T.add(racks);
  const beam = grp(mesh(G('cyl', 0.25, 0.25, 2, 16), M(0x7a5a3a, { tex: ['planks', 1, 1] }), 0, 0.9, 0, { rz: 0.5 }), mesh(G('box', 0.1, 0.9, 0.1), M(0x5a3a22), 0.8, 0.45, 0));
  at(beam, 3.6, 0, -3); T.add(beam);
  const demoHide = mesh(hideGeo, new THREE.MeshStandardMaterial({ ...tex('leather', 1, 1), color: 0xd8c0a0, roughness: 0.85, side: THREE.DoubleSide }), 0, 0, 0, { s: [0.5, 0.5, 1] }); T.add(demoHide);
  const tn = C.tanner(); T.add(tn.root);
  const pole = mesh(G('cyl', 0.025, 0.025, 2.4, 8), M(0x6a4a2a), 0, -0.3, 0.05); tn.armR.hand.add(pole);
  const pf2 = C.pureFinder(); T.add(pf2.root);
  const coins = []; for (let i = 0; i < 5; i++) { const c = mesh(G('cyl', 0.03, 0.03, 0.006, 16), M(0xe0b040, { metal: 1, rough: 0.2 }), 0, 0, 0); T.add(c); coins.push(c); }
  const steamT = []; vats.forEach((v, i) => { const s = FX.smoke(v.position.clone().add(V(0, 0.6, 0)), { count: 8, height: 2, size: 0.6, opacity: 0.18, color: 0xd8d0c0, wind: 0.2, speed: 0.15, seed: i }); T.add(s); T.reg(s); });
  hemi(T.scene, 0xd8c8a8, 0x3a2a18, 0.7);
  const skyl = new THREE.DirectionalLight(0xfff0d8, 1.8); skyl.position.set(-4, 10, 6); skyl.castShadow = true; skyl.shadow.mapSize.set(2048, 2048); Object.assign(skyl.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 }); T.add(skyl);
  for (let i = 0; i < 3; i++) T.add(mesh(G('plane', 1.4, 1.8), M(0xfff0d8, { emissive: 0xfff0d0, ei: 1.0 }), -7.95, 3.5, -3 + i * 3, { ry: Math.PI / 2, cast: false }));
  const dustT = FX.particles({ count: 200, box: [14, 5, 10], center: [0, 2.5, 0], mode: 'drift', color: 0xffe8c0, size: 0.03, opacity: 0.6, additive: true, seed: 51 }); T.add(dustT); T.reg(dustT);

  // ===== Pedestal reveal =====
  const R = base(ctx, { bg: 0x0a0806, env: 0.7 });
  R.scene.fog = new THREE.FogExp2(0x0a0806, 0.05);
  R.add(mesh(G('plane', 40, 40), M(0x1a1410, { rough: 0.3, metal: 0.3 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false }));
  const ped = grp(mesh(G('cyl', 0.6, 0.7, 1.0, 32), M(0x2a1e16, { rough: 0.3, metal: 0.2, tex: ['marble', 1, 1] }), 0, 0.5, 0), mesh(G('cyl', 0.65, 0.65, 0.06, 32), M(0xd8b060, { metal: 1, rough: 0.25 }), 0, 1.03, 0));
  R.add(ped);
  const bt = boot(); bt.position.set(-0.15, 1.06, 0); R.add(bt);
  const bt2 = boot(); bt2.position.set(0.18, 1.06, 0.1); bt2.rotation.y = 0.3; R.add(bt2);
  const satchel = grp(mesh(G('box', 0.5, 0.36, 0.14), M(0x7a4020, { tex: ['leather', 1, 1], rough: 0.4, physical: true, clearcoat: 0.5 }), 0, 0.18, 0), mesh(G('torus', 0.2, 0.02, 6, 20, Math.PI), M(0x5a2a10), 0, 0.36, 0));
  satchel.position.set(1.4, 0, 0.4); satchel.rotation.y = -0.5; R.add(satchel);
  const spot = new THREE.SpotLight(0xfff0d0, 160, 14, 0.4, 0.5, 1.4); spot.position.set(1.5, 5, 3); spot.target.position.set(0, 1.2, 0); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); R.add(spot); R.add(spot.target);
  const rimR = new THREE.DirectionalLight(0xa8b8ff, 1.2); rimR.position.set(-3, 3, -4); R.add(rimR);
  R.add(new THREE.AmbientLight(0x3a2a1a, 0.6));
  const spark = FX.particles({ count: 120, box: [4, 3, 4], center: [0, 1.6, 0], mode: 'firefly', color: 0xffe0a0, size: 0.04, additive: true, seed: 61 }); R.add(spark); R.reg(spark);

  const shotsA = [
    { a: 0, b: 13, cam: path([[-34, 6, 2], [-22, 3.2, 1.5], [-12, 2.0, 1.0]], [[0, 1.5, 0], [0, 1.4, 0], [-4, 1.2, 0]], 42) },
    { a: 13, b: 27, cam: (u, s) => { const x = pfX(13 + s); return { pos: V(x + 2.6, 1.3, 2.6), look: V(x, 0.8, 0.2), fov: 36 }; }, ease: (u) => u },
  ];
  function pfX(t) { return lerp(-10, -4, clamp((t - 13) / 14)); }
  const shotsT = [
    { a: 27, b: 42, cam: (u, s) => { const k = s; if (k < 4) return { pos: V(-2.4, 2.4, 2.6), look: V(-2.1, 0.6, -1.5), fov: 38 }; if (k < 8) return { pos: V(2.0, 1.8, -0.2), look: V(3.6, 1.0, -3), fov: 38 }; if (k < 11) return { pos: V(-1.0, 1.9, 4.6), look: V(1.0, 1.9, 1.5), fov: 40 }; return { pos: V(1.2, 1.7, 3.6), look: V(0.5, 1.5, 0.9), fov: 34 }; }, ease: (u) => u },
    { a: 42, b: 52, cam: path([[-1.8, 1.7, 4.0], [-0.6, 1.5, 3.0]], [[-0.3, 1.3, 1.5], [-0.3, 1.2, 1.5]], 36) },
  ];

  return {
    scene: A.scene, camera: A.camera,
    post: { bloom: 0.45, threshold: 0.88, vignette: 0.38, sat: 0.9, contrast: 1.05, tint: [1.05, 1.0, 0.92] },
    update(lt) {
      // ---- pedestal
      if (lt >= 52) {
        R.tick(lt);
        const u = clamp((lt - 52) / 8);
        bt.rotation.y = lt * 0.5; bt2.rotation.y = 0.3 - lt * 0.3;
        spot.intensity = 160 * ss(52.6, 53.2, lt);
        R.camera.position.set(Math.sin(u * 0.8) * 2.5, lerp(1.85, 1.6, u), Math.cos(u * 0.8) * 2.5); R.camera.lookAt(0.1, 1.35, 0);
        if (R.camera.fov !== 34) { R.camera.fov = 34; R.camera.updateProjectionMatrix(); }
        return { scene: R.scene, camera: R.camera, fade: 1 - ss(52, 52.3, lt), post: { bloom: 0.7, threshold: 0.7, vignette: 0.55, sat: 1.1, tint: [1.05, 0.98, 0.9] } };
      }
      // ---- tannery
      if (lt >= 27) {
        T.tick(lt);
        // demo hide path: vat soak -> beam scrape -> hang -> finished leather
        const k = lt - 27;
        const hm = demoHide.material;
        if (k < 4) { demoHide.position.set(-2.1, lerp(1.6, 0.5, ease.inOut(clamp(k / 2))), -1.5); demoHide.rotation.set(-Math.PI / 2, 0, k * 0.2); hm.color.setHex(0xd8c0a0); }
        else if (k < 8) { demoHide.position.set(3.6, 1.15, -3); demoHide.rotation.set(0, 0, 0.5 - Math.PI / 2); demoHide.rotation.set(-1.1, 0, 0.5); hm.color.lerpColors(new THREE.Color(0xc8a878), new THREE.Color(0xb08a5a), clamp((k - 4) / 4)); }
        else if (k < 11) { demoHide.position.set(1.0, 1.9, 1.5); demoHide.rotation.set(0, 0.2, Math.PI / 2); demoHide.scale.set(0.5, 0.5, 1); hm.color.setHex(0x9a6a3a); }
        else { demoHide.position.set(0.5, 1.55, 0.9); demoHide.scale.set(0.55, 0.55, 1); demoHide.rotation.set(0, 0.5 + Math.sin(lt) * 0.25, Math.PI / 2); hm.color.lerpColors(new THREE.Color(0x9a6a3a), new THREE.Color(0x6a3416), clamp((k - 11) / 2)); hm.roughness = lerp(0.85, 0.35, clamp((k - 11) / 2)); }
        demoHide.visible = k < 15;
        rest(tn);
        if (k < 4) { at(tn.root, -1.0, 0, -1.4, -Math.PI / 2); tn.armR.sh.rotation.x = -1.4 + Math.sin(lt * 3) * 0.3; tn.armL.sh.rotation.x = -1.2; tn.chest.rotation.x = 0.3; pole.visible = true; }
        else if (k < 8) { at(tn.root, 3.6, 0, -2.0, Math.PI); tn.chest.rotation.x = 0.4; tn.armR.sh.rotation.x = -1.2 + Math.sin(lt * 6) * 0.35; tn.armL.sh.rotation.x = -1.2 + Math.sin(lt * 6) * 0.35; pole.visible = false; }
        else { at(tn.root, -0.6, 0, 0.9, 0.4); pole.visible = false; tn.armR.sh.rotation.x = k > 15 ? -0.9 : -0.2; tn.armR.el.rotation.x = k > 15 ? -0.7 : 0; }
        setFace(tn, { mouth: k > 15 ? 'grin' : 'flat', brow: 0.2 });
        // sale (42..52)
        pf2.root.visible = k >= 15;
        if (k >= 15) {
          rest(pf2); at(pf2.root, -0.9, 0, 1.3, 0.9);
          const give = ss(16.2, 17.2, lt - 27 + 27 - 27 + 27 - 27 + 0) ;
          pf2.armL.sh.rotation.x = -0.9; pf2.armL.el.rotation.x = -0.5;
          pf2.armR.sh.rotation.x = lt > 45.8 ? -1.2 : -0.2; pf2.armR.el.rotation.x = lt > 45.8 ? -0.9 : 0;
          setFace(pf2, { mouth: lt > 46.4 ? 'grin' : 'smile', lid: 0.2 }); lookAtWorld(pf2, tn.head.getWorldPosition(new THREE.Vector3()), 0.8);
          lookAtWorld(tn, pf2.head.getWorldPosition(new THREE.Vector3()), 0.8);
        }
        coins.forEach((c, i) => { const t0 = 45.9 + i * 0.12, u = clamp((lt - t0) / 0.5); c.visible = lt > t0; const a = tn.armR.hand.getWorldPosition(new THREE.Vector3()), b = pf2.armR.hand.getWorldPosition(new THREE.Vector3()); c.position.lerpVectors(a, b, u).add(V(0, Math.sin(u * Math.PI) * 0.35, 0)); c.rotation.x = lt * 12 + i; if (u >= 1) c.position.add(V((i - 2) * 0.015, 0.03 + i * 0.008, 0)); });
        runShots(shotsT, lt, T.camera);
        const cut = [31, 35, 38].some((c) => lt > c - 0.12 && lt < c + 0.12);
        return { scene: T.scene, camera: T.camera, fade: Math.max(1 - ss(27, 27.35, lt), ss(51.6, 52, lt), cut ? 0.6 : 0), post: { bloom: 0.5, threshold: 0.85, tint: [1.06, 1.0, 0.9], sat: 0.95 } };
      }
      // ---- market
      A.tick(lt); sk.userData.u.time.value = lt;
      shoppers.forEach((s, i) => { rest(s); s.armR.sh.rotation.x = -0.5 + Math.sin(lt * 2 + i) * 0.2; idle(s, lt + i); });
      const hx = -40 + ((lt * 2.2) % 80); at(horse, hx, 0, -2.2, Math.PI / 2); horseWalk(horse, lt * 4);
      at(strayDog.root, 12 - ((lt * 1.6) % 30), 0, 2.4, -Math.PI / 2); dogRun(strayDog, lt * 6, 0.4);
      pigeons.forEach((p, i) => { p.position.set(-8 + (i % 5) * 0.6 + Math.sin(lt + i) * 0.1, 0.22, 1.5 + Math.floor(i / 5) * 0.5); p.rotation.y = Math.sin(lt * 0.7 + i) * 2; p.children[1].position.z = 0.08 + Math.max(0, Math.sin(lt * 5 + i)) * 0.03; });
      rest(pf);
      const x = lt < 13 ? -9 : pfX(lt);
      at(pf.root, x, 0.22, 0.4, Math.PI / 2);
      const pick = (lt > 17.6 && lt < 19.6) || (lt > 20.6 && lt < 22.6);
      if (lt >= 13 && !pick && lt < 23.5) walk(pf, lt * 4, 0.7);
      if (pick) { pf.chest.rotation.x = 0.85; pf.hips.position.y = 0.82; pf.armR.sh.rotation.x = -1.3; pf.legL.hip.rotation.x = -0.5; pf.legL.knee.rotation.x = 0.7; setFace(pf, { mouth: 'flat', lid: 0.3, look: [0, -1] }); }
      else setFace(pf, { mouth: 'smile', lid: 0.2 });
      blobs.forEach((b, i) => { const bx = -6.2 + i * 1.5; b.position.set(bx, 0.25, 0.75); b.visible = !(lt > 18.6 + i * 3 && i < 2) && lt >= 13; });
      // shrug + question (24..27)
      const shrug = ss(23.6, 24.2, lt);
      if (shrug > 0) { at(pf.root, x, 0.22, 0.4, Math.PI / 2 + 1.2 * shrug); pf.armR.sh.rotation.z = -0.9 * shrug; pf.armR.el.rotation.x = -1.2 * shrug; pf.chest.rotation.x = 0; pf.head.rotation.z = 0.2 * shrug; setFace(pf, { mouth: 'flat', brow: -0.6 * shrug, browY: shrug }); lookAtWorld(pf, A.camera.position, shrug); }
      qm.visible = lt > 24 && lt < 27; qm.position.set(x, 2.2, 0.4); qm.material.opacity = clamp((lt - 24) * 3);
      // gentleman recoils
      rest(gent); at(gent.root, x + 1.4, 0.22, -0.9, -Math.PI / 2 - 0.4);
      const rec = ss(18.0, 18.4, lt) * (1 - ss(21, 22, lt));
      gent.chest.rotation.x = -0.25 * rec; gent.armR.sh.rotation.x = -1.4 * rec; gent.armR.el.rotation.x = -1.5 * rec; setFace(gent, { mouth: rec > 0.3 ? 'frown' : 'flat', brow: rec * 0.8, lid: rec * 0.3 });
      gent.root.visible = lt >= 13;
      sunL.userData.focus(V(lt < 13 ? -10 : x, 0, 0), lt < 13 ? 24 : 9);
      runShots(shotsA, lt, A.camera);
      return { fade: lt >= 13 ? Math.max(1 - ss(13, 13.3, lt) * 1, ss(26.6, 27, lt)) * (lt < 13.3 || lt > 26.6 ? 1 : 0) : 0 };
    },
  };
}
