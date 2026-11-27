// SCENE 9 — CONCLUSION (8:00–8:45), local time 0..45
import * as THREE from 'three';
import { base, sun, hemi, runShots, path, V, ground, surround, P, FX, M, G, mesh, grp, at, rest, walk, idle, setFace, setGrip, reachArm, rng, clamp, ss, ease, lerp } from './common.js';
import * as C from './cast.js';
import { lookAtWorld, dogRun } from '../characters.js';

export function outro(ctx) {
  const A = base(ctx, { fog: 0xf0c49a, fogDensity: 0.004, env: 0.5 });
  const sk = FX.sky({ top: 0x3a5aa8, mid: 0xf0c49a, bot: 0xf0c49a, sunDir: [-0.6, 0.18, -0.8], sunCol: 0xffc890, sunSize: 1.5, glow: 1.0, clouds: 0.5, cloudCol: 0xffe0c8 }); A.add(sk);
  const sunL = sun(A.scene, { color: 0xffd0a0, intensity: 3.2, dir: [-0.7, 0.55, -0.6], size: 18 });
  hemi(A.scene, 0xa8b8e8, 0x6a5040, 1.0);
  A.add(surround({ seed: 21, inner: 40, trees: 2600 }));
  A.add(mesh(new THREE.CircleGeometry(14, 64), M(0xffffff, { tex: ['cobble', 7, 7], rough: 0.7 }), 0, 0.02, 0, { rx: -Math.PI / 2, cast: false }));
  A.add(mesh(new THREE.RingGeometry(14, 15, 64), M(0xb0a898, { tex: ['stone', 12, 1] }), 0, 0.03, 0, { rx: -Math.PI / 2, cast: false }));
  // ring of buildings mixing both eras
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2; if (Math.abs(Math.sin(a / 2 - 0.0)) < 0.2) continue;
    const b = i % 2 ? P.tudorHouse({ seed: 300 + i, floors: 2 }) : P.victorianHouse({ seed: 400 + i, w: 5, floors: 2 });
    b.position.set(Math.sin(a) * 22, 0, Math.cos(a) * 22); b.rotation.y = a + Math.PI; A.add(b);
  }
  const ct = P.clockTower(16); ct.scale.setScalar(0.8); at(ct, 0, 0, -26); A.add(ct);
  const lampPost = P.gasLamp(true); at(lampPost, 4.6, 0, -1.2); A.add(lampPost);
  const pl = new THREE.PointLight(0xffc070, 10, 10, 1.6); pl.position.set(4.6, 3.9, -1.2); A.add(pl);
  const fountain = grp(mesh(G('cyl', 1.8, 2.0, 0.6, 32), M(0xc8bca8, { tex: ['stone', 3, 0.4] }), 0, 0.3, 0)); const fw = FX.water(3, 3, { color: 0x4a8aa0, rep: 1, rep2: 1 }); fw.geometry = new THREE.CircleGeometry(1.7, 32); fw.position.y = 0.55; fountain.add(fw); A.reg(fw); at(fountain, 0, 0, -6); A.add(fountain);
  const props = [P.barrel(0.9), P.cart(), P.crate(), P.sack()]; [[-6, -4], [7, 2.5], [-7, 3], [-6.5, -3]].forEach(([x, z], i) => { at(props[i], x, 0, z, i); A.add(props[i]); });
  const petals = FX.particles({ count: 200, box: [24, 8, 24], center: [0, 4, 0], mode: 'drift', color: 0xffe0b0, size: 0.05, opacity: 0.8, additive: true, seed: 81 }); A.add(petals); A.reg(petals);
  const smokes = [];
  // the seven
  const cast = [C.gongFarmer(), C.knockerUp(), C.leechCollector(), C.groom(), C.turnspitBoy(), C.pureFinder(), C.lamplighter()];
  const dog = C.turnspitDog(); A.add(dog.root);
  cast.forEach((c, i) => { const a = (i - 3) * 0.36; at(c.root, Math.sin(a) * 4.2, 0, -Math.cos(a) * 4.2 + 2.6, -a); A.add(c.root); });
  A.add(cast[1].props.pole); A.add(cast[6].props.pole);
  // poles stand upright at their owners' right sides, held by the right hand
  const uprightPole = (rig, len) => { rig.root.updateMatrixWorld(true); const side = new THREE.Vector3(-0.34, 0, 0.1).applyQuaternion(rig.root.quaternion); const foot = rig.root.position.clone().add(side); foot.y = 0.02; rig.props.pole.userData.set(foot, foot.clone().add(V(0, len, 0)).addScaledVector(side, 0.15)); reachArm(rig, 'R', rig.props.pole.userData.at(1.0), [-0.8, -1, -0.2]); setGrip(rig, 'R', 1); };
  cast[3].props.towel.visible = true;
  const gfL = new THREE.PointLight(0xffa850, 3, 4, 2); A.add(gfL);

  const shots = [
    { a: 0, b: 29, cam: (u) => { const a = lerp(-0.9, 0.9, u); return { pos: V(Math.sin(a) * 8.5, lerp(3.4, 2.2, u), 2.6 + Math.cos(a) * 8.5), look: V(0, 1.2, -0.6), fov: 38 }; }, ease: (u) => ease.inOut(u) },
    { a: 39, b: 45, cam: (u) => { const h = cast[0].head.getWorldPosition(new THREE.Vector3()).add(V(0, 0.1, 0)); const d = lerp(2.6, 1.3, ease.inOut(u)); const f = V(Math.sin(-cast[0].root.rotation.y * -1), 0, 1); return { pos: V(h.x + 0.6 * (1 - u) + 0.35, h.y + 0.05, h.z + d), look: h, fov: 30 }; }, ease: (u) => u },
  ];

  return {
    scene: A.scene, camera: A.camera,
    post: { bloom: 0.55, threshold: 0.85, vignette: 0.36, sat: 1.1, contrast: 1.04, tint: [1.05, 1.0, 0.94] },
    update(lt) {
      // flashbacks (29..39): reuse the real scenes, sepia-toned
      if (lt >= 29 && lt < 39) {
        const fb = lt < 32.3 ? { id: 'gong', lt: 36.4 + (lt - 29) } : lt < 35.6 ? { id: 'knocker', lt: 32.2 + (lt - 32.3) } : { id: 'lamp', lt: 40.0 + (lt - 35.6) };
        return { delegate: fb, hideHud: false, flash: [29, 32.3, 35.6].some((c) => lt >= c && lt < c + 0.1) ? 0.35 : 0, post: { sat: 0.55, tint: [1.12, 1.0, 0.82], vignette: 0.6, grain: 0.07, contrast: 1.1 } };
      }
      A.tick(lt); sk.userData.u.time.value = lt;
      cast.forEach((c, i) => { rest(c); idle(c, lt + i); setFace(c, { mouth: 'smile', lid: 0.1 }); });
      const [gf, ku, lc, gr, boy, pf, ll] = cast;
      gf.armR.sh.rotation.x = -0.25; gf.armR.el.rotation.x = -0.5; gf.armL.sh.rotation.x = -0.5; gf.armL.el.rotation.x = -0.4;
      gf.props.lantern.getWorldPosition(gfL.position);
      uprightPole(ku, 4.0); ku.head.rotation.x = -0.1;
      lc.armL.sh.rotation.x = -2.6 + Math.sin(lt * 2) * 0.1; lc.armL.el.rotation.x = -0.3; setFace(lc, { mouth: 'grin' });
      gr.chest.rotation.x = 0.35 + Math.sin(lt * 1.2) * 0.1; gr.armL.sh.rotation.x = -0.9; gr.armL.el.rotation.x = -0.9; setFace(gr, { mouth: 'grin', lid: 0.3 });
      boy.armR.sh.rotation.z = -0.3; boy.armR.sh.rotation.x = -0.9 + Math.sin(lt * 6) * 0.3; setFace(boy, { mouth: 'grin' });
      at(dog.root, boy.root.position.x + 0.7, 0, boy.root.position.z + 0.5, boy.root.rotation.y + 0.5); dogRun(dog, lt * 2, 0.08); dog.tail.rotation.y = Math.sin(lt * 14) * 0.7;
      pf.armR.sh.rotation.z = -0.4; setFace(pf, { mouth: 'smile' });
      uprightPole(ll, 2.5); ll.props.flameM.emissiveIntensity = 1.4 + Math.sin(lt * 14) * 0.2;
      if (lt >= 39) { setFace(gf, { mouth: 'smile', lid: 0.25, brow: -0.2 }); lookAtWorld(gf, A.camera.position, ss(39.5, 40.5, lt)); }
      sunL.userData.focus(V(0, 0, 0), 12);
      runShots(shots, lt, A.camera);
      return { fade: ss(40.6, 41.4, lt), hideHud: lt > 41 };
    },
  };
}
