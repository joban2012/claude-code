// SCENE 2 — THE GONG FARMER (0:50–1:55), local time 0..65
import * as THREE from 'three';
import { base, sun, hemi, runShots, path, V, medievalTown, room, ground, P, FX, M, G, mesh, grp, at, rest, walk, idle, setFace, rng, clamp, ss, ease, lerp, surround } from './common.js';
import * as C from './cast.js';
import { makeFly, lookAtWorld } from '../characters.js';

export function gong(ctx) {
  const A = base(ctx, { fog: 0x0b1428, fogDensity: 0.006, env: 0.12 });
  const sk = FX.sky({ top: 0x02040c, mid: 0x0b1428, bot: 0x0b1428, sunDir: [-0.3, 0.45, -1], sunCol: 0x6a80c0, glow: 0.25, stars: 1.2 });
  A.add(sk);
  A.add(FX.moon([-160, 230, -520], 24));
  const moonL = sun(A.scene, { color: 0x8aa4e8, intensity: 1.3, dir: [-0.3, 0.6, -1], size: 40 });
  hemi(A.scene, 0x2a3a6a, 0x0a0a10, 0.55);
  const town = medievalTown(2, { surround: { grass: 0x6a7860, hillColor: 0x5a6a50, leaf: 0x34502a, mountainColor: 0x2a3450 } });
  A.add(town.group);
  const fireflies = FX.particles({ count: 120, box: [60, 3, 60], center: [0, 1, 0], mode: 'firefly', color: 0xd8ff90, size: 0.12, additive: true, seed: 3 });
  A.add(fireflies); A.reg(fireflies);
  const mist = FX.fogBank({ count: 40, color: 0x40507a, opacity: 0.18, box: [120, 1.5, 120], size: 12, y: 0.5 }); A.add(mist); A.reg(mist);
  // hero, cart and barrels on the main street
  const gf = C.gongFarmer(); A.add(gf.root);
  const lanL = new THREE.PointLight(0xffa850, 7, 9, 1.8); lanL.castShadow = true; lanL.shadow.mapSize.set(512, 512); lanL.shadow.bias = -0.003; A.add(lanL);
  const cart = P.cart(); at(cart, 2.2, 0, 24, Math.PI); A.add(cart);
  const barrels = []; for (let i = 0; i < 3; i++) { const b = P.barrel(0.75); b.position.set(-0.35 + (i % 2) * 0.7, 0.64, -0.5 + i * 0.5); cart.add(b); barrels.push(b); }
  const bucketH = P.bucket(0x4a3018); A.add(bucketH);
  const stink = FX.particles({ count: 40, box: [1.2, 2, 1.2], center: [0, 0, 0], mode: 'rise', color: 0x9ac850, size: 0.18, opacity: 0.35, seed: 5, speed: 0.25 }); A.add(stink); A.reg(stink);
  const sleepers = [];
  for (let i = 0; i < 4; i++) { const z = FX.zzz(); A.add(z); A.reg(z); sleepers.push(z); }
  [[-6.6, 5.4, 22], [6.6, 5.2, 30], [-6.6, 5.6, 36], [6.6, 2.8, 16]].forEach((p, i) => sleepers[i].position.set(...p));
  const flies = [makeFly(), makeFly()]; flies.forEach((f) => A.add(f));

  // ===== Interior (household) =====
  const I = base(ctx, { bg: 0x0a0806, env: 0.15 });
  const rm = room(8, 6, 3.2, { timber: true }); I.add(rm);
  const fp = grp(mesh(G('box', 2.4, 2.2, 0.8), M(0x7a7266, { tex: ['stone', 1, 1] }), 0, 1.1, 0), mesh(G('box', 1.4, 1.1, 0.5), M(0x0a0806), 0, 0.6, 0.2));
  at(fp, -1.6, 0, -2.7); I.add(fp);
  const embers = FX.fire({ width: 0.7, intensity: 8, distance: 7, embers: 15, cores: 3, shadow: true }); embers.position.set(-1.6, 0.15, -2.4); I.add(embers); I.reg(embers);
  const tbl = P.table(1.8, 0.9); at(tbl, 1.2, 0, -0.8); I.add(tbl);
  const cnd = P.candle(2); cnd.position.set(1.2, 0.84, -0.8); I.add(cnd);
  [P.stool(), P.stool()].forEach((s, i) => { at(s, 0.6 + i * 1.2, 0, 0, 0); I.add(s); });
  const bd = P.bed(); at(bd, 2.6, 0, -1.6, -Math.PI / 2); I.add(bd);
  const sl = C.sleeper(); const slG = new THREE.Group(); sl.root.rotation.x = -Math.PI / 2; slG.add(sl.root); slG.position.set(2.6, 0.82, -1.6 + 0.95); slG.rotation.y = -Math.PI / 2; I.add(slG);
  sl.root.position.set(0, 0, 0); slG.position.set(2.6 - 0.95, 0.82, -1.6);
  setFace(sl, { lid: 1, mouth: 'o' });
  const izz = FX.zzz(); izz.position.set(2.0, 1.4, -1.6); I.add(izz); I.reg(izz);
  const shelf = P.shelfWithJars(4, 1.6); at(shelf, -3.6, 0, 0.5, Math.PI / 2); I.add(shelf);
  for (let i = 0; i < 3; i++) { const p = P.copperPot(0.8); at(p, -2.6 + i * 0.5, 2.3, -2.9); I.add(p); }
  const win = mesh(G('box', 1.0, 0.9, 0.05), M(0x2a3a6a, { emissive: 0x3a5aa8, ei: 0.6 }), 2.0, 1.8, -2.98, { cast: false }); I.add(win);
  for (const [w, h, x, y] of [[1.15, 0.1, 2.0, 2.28], [1.15, 0.1, 2.0, 1.32], [0.1, 1.0, 1.45, 1.8], [0.1, 1.0, 2.55, 1.8], [0.05, 0.9, 2.0, 1.8], [1.0, 0.05, 2.0, 1.8]]) I.add(mesh(G('box', w, h, 0.1), M(0x3a2618), x, y, -2.94));
  for (let i = 0; i < 4; i++) { const sk2 = P.sack([0xc8b088, 0xb09870][i % 2]); at(sk2, -3.2 + (i % 2) * 0.5, 0, -2.4 + Math.floor(i / 2) * 0.6); I.add(sk2); }
  const br = P.barrel(0.9); at(br, -3.3, 0, 1.6); I.add(br);
  const rug = mesh(G('circle', 1.2, 32), M(0x7a3a2a, { tex: ['fabric', 3, 3] }), 0.6, 0.01, 0.2, { rx: -Math.PI / 2, cast: false }); I.add(rug);
  const bread = mesh(G('sphere', 0.12, 12, 8), M(0xc88a4a, { rough: 0.8 }), 1.5, 0.9, -0.7, { s: [1.4, 0.7, 1] }); I.add(bread);
  const jug = mesh(G('cyl', 0.07, 0.09, 0.22, 12), M(0x8a6a4a, { rough: 0.6 }), 0.8, 0.95, -0.9); I.add(jug);
  hemi(I.scene, 0x3a4a7a, 0x1a1008, 0.35);
  const moonBeam = new THREE.SpotLight(0x8aa4ff, 30, 12, 0.35, 0.8, 1.5); moonBeam.position.set(2.0, 2.2, -3.6); moonBeam.target.position.set(0.8, 0, 1); I.add(moonBeam); I.add(moonBeam.target);

  // ===== Cutaway diorama: privy above, cesspit below =====
  const X = base(ctx, { bg: 0x0b1020, env: 0.25 });
  const dk = FX.sky({ top: 0x050812, mid: 0x14203a, bot: 0x0b1020, stars: 0.8 }); X.add(dk);
  const xs = surround({ seed: 11, inner: 14, grass: 0x4a5a40, hillColor: 0x3a4a34, leaf: 0x2a4024, mountainColor: 0x1e2840, trees: 1200 }); xs.position.y = -4.8; X.add(xs);
  X.scene.fog = new THREE.FogExp2(0x0b1020, 0.012);
  const soilM = M(0xffffff, { tex: ['soil', 2, 1] });
  // ground slab cut open toward camera (+z)
  const slab = new THREE.Group(); X.add(slab);
  // Layered ground block cut open at z=0.3, with a real hollow pit (x pitX±1.45, z -1.07..0.3, y -3.58..0).
  const pitX = 1.5, Z0 = -5, Z1 = 0.3, X0 = -7, X1 = 7, px0 = pitX - 1.45, px1 = pitX + 1.45, pz0 = -1.07, pyB = -3.58;
  const layers = [[0, -0.3, M(0x5a7040, { tex: ['grass', 4, 2] })], [-0.3, -1.7, M(0x6a4a2e, { tex: ['soil', 4, 1] })], [-1.7, -3.3, M(0x5a3a22, { tex: ['soil', 4, 1] })], [-3.3, -4.8, M(0x8a7a66, { tex: ['stone', 3, 1] })]];
  const block = (x0, x1, y0, y1, z0, z1, m) => slab.add(mesh(new THREE.BoxGeometry(x1 - x0, y0 - y1, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  for (const [y0, y1, m] of layers) {
    const top = Math.min(y0, 0), cutBottom = Math.max(y1, pyB);
    if (y0 > pyB) { // layer intersects the pit depth
      block(X0, px0, y0, y1, Z0, Z1, m); block(px1, X1, y0, y1, Z0, Z1, m);
      block(px0, px1, y0, y1, Z0, pz0, m);
      if (y1 < pyB) block(px0, px1, pyB, y1, pz0, Z1, m);
    } else block(X0, X1, y0, y1, Z0, Z1, m);
  }
  const brickM = M(0x8a4a38, { tex: ['brick', 1, 1.5] });
  slab.add(mesh(G('box', 0.12, 3.5, 1.37), brickM, px0 + 0.06, -1.79, -0.385));
  slab.add(mesh(G('box', 0.12, 3.5, 1.37), brickM, px1 - 0.06, -1.79, -0.385));
  slab.add(mesh(G('box', 2.9, 3.5, 0.12), brickM, pitX, -1.79, pz0 + 0.06));
  slab.add(mesh(G('box', 2.9, 0.12, 1.37), brickM, pitX, pyB + 0.06, -0.385));
  const fillM = M(0x4a3218, { rough: 0.35, metal: 0.05 });
  const fill = mesh(G('box', 2.66, 1, 1.25), fillM, pitX, -3.4, -0.36); slab.add(fill);
  const bubbles = FX.particles({ count: 30, box: [2.2, 0.4, 2], center: [pitX, 0, -0.35], mode: 'rise', color: 0x7a5a2a, size: 0.09, opacity: 0.8, seed: 9, speed: 0.6 }); slab.add(bubbles);
  // privy shed above the pit, cottage beside it
  const shed = new THREE.Group();
  shed.add(mesh(G('box', 1.4, 2.2, 1.4), M(0x6a4a2e, { tex: ['planks', 1, 1] }), 0, 1.1, 0));
  shed.add(mesh(G('box', 1.7, 0.1, 1.7), M(0x4a3020, { tex: ['planks', 1, 1] }), 0, 2.3, 0, { rz: 0.15 }));
  shed.add(mesh(G('box', 0.15, 0.15, 0.05), M(0xffd890, { emissive: 0xffa040, ei: 0.4 }), 0, 1.8, 0.71, { cast: false }));
  at(shed, pitX, 0, -0.75); slab.add(shed);
  const cot = P.tudorHouse({ seed: 21, floors: 2, w: 5, d: 4 }); at(cot, -4, 0, -3.0, 0); slab.add(cot);
  const ladder = P.ladder(3.6); ladder.position.set(pitX - 0.9, -3.4, -0.5); ladder.rotation.z = 0.15; slab.add(ladder);
  const gf2 = C.gongFarmer(); slab.add(gf2.root);
  const lan2 = new THREE.PointLight(0xffa850, 6, 7, 1.8); X.add(lan2);
  X.add(new THREE.AmbientLight(0x3a4a7a, 0.5));
  const xm = new THREE.DirectionalLight(0x8aa4e8, 1.0); xm.position.set(-5, 10, 8); X.add(xm);
  const cutLight = new THREE.SpotLight(0xffe0c0, 40, 20, 0.6, 0.7, 1.5); cutLight.position.set(pitX, 2, 8); cutLight.target.position.set(pitX, -2, 0); X.add(cutLight); X.add(cutLight.target);

  const shotsA = [
    { a: 0, b: 10, cam: path([[-60, 46, 104], [-30, 26, 62], [-10, 9, 40], [-2, 3.2, 31]], [[0, 0, 14], [0, 1, 22], [0, 1.5, 24], [1.2, 1.4, 23.5]], 38) },
    { a: 10, b: 15, cam: (u) => ({ pos: V(lerp(-1.4, 1.6, u), lerp(1.3, 1.5, u), lerp(28.2, 27.4, u)), look: V(0.6, 1.25, 24.8), fov: 32 }) },
  ];
  const shotsE = [
    { a: 45, b: 57, cam: path([[6, 3, 32], [4.6, 2.2, 29], [4.0, 1.8, 27.4]], [[1.6, 1, 24], [1.6, 1, 24.2], [1.4, 1.2, 24.6]], 34) },
    { a: 57, b: 65, cam: (u) => ({ pos: V(0.95, 1.66, lerp(26.2, 25.6, u)), look: V(0.9, 1.62, 24.4), fov: 30, shake: 0.006 }) },
  ];

  return {
    scene: A.scene, camera: A.camera,
    post: { bloom: 0.8, threshold: 0.65, vignette: 0.45, sat: 0.95, contrast: 1.08, tint: [0.92, 0.97, 1.08], exposure: 1.1 },
    update(lt) {
      // ---------- interior (15..21)
      if (lt >= 15 && lt < 21) {
        I.tick(lt); const u = (lt - 15) / 6;
        cnd.userData.fm.emissiveIntensity = 2 + Math.sin(lt * 13) * 0.3;
        I.camera.position.set(lerp(-1.5, 0.6, ease.inOut(u)), lerp(1.7, 0.9, ease.inOut(u)), lerp(3.2, 1.4, ease.inOut(u)));
        I.camera.lookAt(lerp(0.5, 1.5, u), lerp(1.0, 0.2, u), -1.5);
        if (I.camera.fov !== 38) { I.camera.fov = 38; I.camera.updateProjectionMatrix(); }
        return { scene: I.scene, camera: I.camera, fade: Math.max(1 - ss(15, 15.35, lt), ss(20.6, 21, lt)), post: { bloom: 0.7, threshold: 0.7, tint: [1.05, 0.98, 0.92] } };
      }
      // ---------- cutaway (21..45)
      if (lt >= 21 && lt < 45) {
        X.tick(lt); bubbles.userData.update(lt);
        const lvl = lt < 30 ? 0.45 : lt < 36 ? lerp(0.45, 2.4, ease.inOut((lt - 30) / 6)) : lerp(2.4, 2.2, clamp((lt - 36) / 9));
        fill.scale.y = lvl; fill.position.y = -3.46 + lvl / 2;
        bubbles.position.y = -3.43 + lvl - 0.2;
        rest(gf2);
        // farmer: arrives (33..36), climbs down (36..40), reacts (41.6)
        let fx = pitX - 3.5, fy = 0, fry = Math.PI / 2;
        if (lt < 33) { gf2.root.visible = false; }
        else {
          gf2.root.visible = true;
          if (lt < 36) { fx = lerp(-6, pitX - 1.6, ease.out((lt - 33) / 3)); walk(gf2, lt * 5, 0.8, { heavy: 0.5 }); gf2.armL.sh.rotation.x = -0.4; }
          else if (lt < 40) { const k = ease.inOut((lt - 36) / 4); fx = pitX - 0.95; fy = lerp(0, -3.4 + lvl + 0.1, k); fry = Math.PI; const c = Math.sin(lt * 6); gf2.armR.sh.rotation.x = -2.6 + c * 0.3; gf2.armL.sh.rotation.x = -2.6 - c * 0.3; gf2.legL.hip.rotation.x = -0.6 * Math.max(0, c); gf2.legR.hip.rotation.x = -0.6 * Math.max(0, -c); gf2.legL.knee.rotation.x = Math.max(0, c); gf2.legR.knee.rotation.x = Math.max(0, -c); }
          else { fx = pitX - 0.6; fy = -3.4 + lvl + 0.05; fry = 0.3; gf2.armR.sh.rotation.x = -1.2 + Math.sin(lt * 3) * 0.4; gf2.chest.rotation.x = 0.3; }
        }
        gf2.root.position.set(fx, fy, -0.3); gf2.root.rotation.y = fry;
        const disg = ss(41.4, 41.7, lt);
        setFace(gf2, { lid: disg * 0.7, brow: disg * 0.8, mouth: disg > 0.5 ? 'frown' : 'flat' });
        gf2.head.rotation.x = -disg * 0.25; gf2.head.rotation.y = disg * 0.5;
        gf2.props.lantern.getWorldPosition(lan2.position); lan2.position.y += 0.15; lan2.visible = gf2.root.visible;
        // camera: wide on the diorama, slides down the cut face, then follows the farmer
        let pos, look;
        if (lt < 30) { const u = ease.inOut((lt - 21) / 9); pos = V(lerp(-2, 1.5, u), lerp(4.5, -0.2, u), lerp(14, 8.2, u)); look = V(lerp(-1, pitX, u), lerp(1, -2.2, u), 0); }
        else if (lt < 36) { const u = ease.inOut((lt - 30) / 6); pos = V(pitX + lerp(0.4, -0.8, u), lerp(-0.6, 0.6, u), lerp(9.5, 10.5, u)); look = V(pitX - 0.2, lerp(-2.2, -1.2, u), -0.3); }
        else { const u = ease.inOut(clamp((lt - 36) / 5)); pos = V(pitX + 0.6, lerp(0.6, -0.6, u), lerp(8.0, 6.4, u)); look = V(pitX - 0.6, lerp(-0.6, -1.8, u), -0.3); }
        X.camera.position.copy(pos); X.camera.lookAt(look);
        if (lt > 41.6 && lt < 42.1) X.camera.position.x += Math.sin(lt * 70) * 0.03;
        if (X.camera.fov !== 36) { X.camera.fov = 36; X.camera.updateProjectionMatrix(); }
        return { scene: X.scene, camera: X.camera, fade: Math.max(1 - ss(21, 21.35, lt), ss(44.6, 45, lt)), post: { bloom: 0.6, threshold: 0.75, tint: [1.0, 0.98, 1.0], sat: 1.05 } };
      }
      // ---------- town exterior (0..15, 45..65)
      A.tick(lt); sk.userData.u.time.value = lt;
      P.WIN.warm.emissiveIntensity = 0.55;
      rest(gf);
      let shovelling = false;
      if (lt < 15) {
        at(gf.root, 0.6, 0, 24.6, 0.25);
        gf.armR.sh.rotation.x = -0.25; gf.armR.el.rotation.x = -0.5; gf.armL.sh.rotation.x = -0.5; gf.armL.el.rotation.x = -0.4;
        idle(gf, lt); setFace(gf, { lid: 0.35, mouth: 'flat', brow: -0.2 });
        if (lt > 10) lookAtWorld(gf, A.camera.position, ss(11.5, 13, lt));
      } else if (lt < 57) {
        shovelling = true;
        at(gf.root, 1.2, 0, 25.2, 2.5);
        const c = (lt * 0.42) % 1, sw = Math.sin(c * Math.PI * 2);
        gf.chest.rotation.x = 0.35 + sw * 0.25; gf.armR.sh.rotation.x = -1.0 - sw * 0.6; gf.armL.sh.rotation.x = -0.9 - sw * 0.5; gf.armR.el.rotation.x = -0.6; gf.armL.el.rotation.x = -0.9;
        gf.props.shovel.rotation.x = -1.2; gf.legL.hip.rotation.x = -0.35; gf.legL.knee.rotation.x = 0.4; gf.hips.position.y = 0.86;
        setFace(gf, { lid: 0.45, mouth: 'frown', brow: 0.4 });
        gf.props.lantern.visible = false;
      } else {
        at(gf.root, 0.9, 0, 24.4, 0.05);
        gf.props.lantern.visible = true;
        gf.armR.sh.rotation.x = -0.15; gf.armL.sh.rotation.x = -0.3; gf.armL.el.rotation.x = -0.4;
        const sigh = ss(60.8, 61.4, lt) * (1 - ss(62.4, 63.4, lt));
        gf.chest.rotation.x = 0.12 + sigh * 0.12; gf.head.rotation.x = 0.05 + sigh * 0.15;
        setFace(gf, { lid: 0.62 + sigh * 0.25 + (Math.sin(lt * 1.3) > 0.97 ? 0.4 : 0), mouth: sigh > 0.3 ? 'o' : 'frown', brow: -0.7, look: [0, 0] });
        lookAtWorld(gf, A.camera.position, 0.8);
      }
      gf.props.lantern.visible = !shovelling;
      if (!shovelling) { gf.props.lantern.getWorldPosition(lanL.position); lanL.position.y += 0.15; }
      else lanL.position.set(1.8, 0.4, 24.4);
      bucketH.position.set(1.85, 0, 24.5);
      stink.position.set(2.2, 0.6, 24.0);
      stink.visible = lt > 45;
      flies.forEach((f, i) => { const a = lt * (3.1 + i) + i * 2; f.position.set(0.9 + Math.cos(a) * 0.28, 1.95 + Math.sin(a * 1.7) * 0.08, 24.45 + Math.sin(a) * 0.25); f.visible = lt > 57; });
      moonL.userData.focus(V(1, 0, 24), lt < 10 ? 40 : 10);
      runShots(lt < 15 ? shotsA : shotsE, lt, A.camera);
      return {};
    },
  };
}
