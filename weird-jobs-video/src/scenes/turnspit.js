// SCENE 6 — THE TURNSPIT (5:05–6:05), local time 0..60
import * as THREE from 'three';
import { base, hemi, runShots, path, V, room, P, FX, M, G, mesh, grp, at, rest, walk, walkDist, idle, setFace, setGrip, reachArm, rng, clamp, ss, ease, lerp } from './common.js';
import * as C from './cast.js';
import { lookAtWorld, dogRun } from '../characters.js';

export function turnspit(ctx) {
  const A = base(ctx, { bg: 0x0e0804, env: 0.3 });
  A.scene.fog = new THREE.FogExp2(0x1a0e06, 0.035);
  A.add(room(18, 13, 7, { wall: 'stone', floor: 'stone', floorColor: 0xb0a090, wallColor: 0xc8b8a0 }));
  // front wall too (closed room, no void behind the camera)
  A.add(mesh(G('plane', 18, 7), M(0xc8b8a0, { tex: ['stone', 6, 2] }), 0, 3.5, 6.5, { ry: Math.PI, cast: false }));
  // great fireplace
  const fpz = -6.5;
  const stoneM = M(0x9a8a78, { tex: ['stone', 2, 2] });
  A.add(mesh(G('box', 1.0, 4.2, 1.6), stoneM, -3.2, 2.1, fpz + 0.8));
  A.add(mesh(G('box', 1.0, 4.2, 1.6), stoneM, 3.2, 2.1, fpz + 0.8));
  A.add(mesh(G('box', 7.4, 1.0, 1.8), stoneM, 0, 4.6, fpz + 0.9));
  A.add(mesh(G('box', 7.8, 0.25, 2.0), M(0x5a3a22, { tex: ['planks', 3, 1] }), 0, 5.2, fpz + 1.0));
  A.add(mesh(G('box', 5.4, 4.0, 0.2), M(0x1a1008, { rough: 1 }), 0, 2.0, fpz + 0.1));
  A.add(mesh(G('box', 5.4, 0.3, 2.6), M(0x3a2a20, { tex: ['stone', 2, 1] }), 0, 0.15, fpz + 1.3));
  // glowing coal bed + logs under the roast
  { const r0 = rng(31); const coals = new THREE.InstancedMesh(G('dodeca', 0.07, 0), new THREE.MeshStandardMaterial({ color: 0x1a0a04, emissive: 0xff5a10, emissiveIntensity: 1.4, roughness: 0.9 }), 160); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pp = new THREE.Vector3(), col = new THREE.Color(); for (let i = 0; i < 160; i++) { const sz = 0.6 + r0() * 0.9; coals.setMatrixAt(i, m4.compose(pp.set((r0() - 0.5) * 2.6, 0.32 + r0() * 0.06, fpz + 1.75 + (r0() - 0.5) * 0.9), q.setFromEuler(new THREE.Euler(r0() * 3, r0() * 3, 0)), sc.set(sz, sz * 0.7, sz))); coals.setColorAt(i, col.setHSL(0.03, 1, 0.1 + r0() * 0.4)); } A.add(coals); }
  const fire = FX.fire({ width: 1.8, intensity: 14, distance: 12, embers: 45, cores: 6, count: 10, shadow: true }); fire.position.set(0, 0.32, fpz + 1.55); A.add(fire); A.reg(fire);
  const smokeF = FX.smoke(V(0, 3.5, fpz + 0.6), { count: 10, height: 2, size: 0.8, opacity: 0.25, color: 0x3a3a3a, wind: 0 }); A.add(smokeF); A.reg(smokeF);
  for (let i = 0; i < 6; i++) { const lg = mesh(G('cyl', 0.12, 0.12, 1.4, 8), M(0x2a1a10, { rough: 1 }), -0.8 + i * 0.32, 0.4, fpz + 1.55, { rz: Math.PI / 2, ry: (i - 2.5) * 0.15 }); A.add(lg); lg.add(mesh(G('cyl', 0.1, 0.1, 0.02, 8), new THREE.MeshStandardMaterial({ color: 0x1a0a04, emissive: 0xff6a1a, emissiveIntensity: 1.2 }), 0, 0.7, 0, { cast: false })); }
  // spit + roast
  const spitY = 1.35, spitZ = fpz + 1.9; // spit sits forward of the fireplace so the crank is in the open
  A.add(mesh(G('box', 0.15, 1.5, 0.15), M(0x2a2a2a, { metal: 0.8, rough: 0.4 }), -2.3, 0.75, spitZ));
  A.add(mesh(G('box', 0.15, 1.5, 0.15), M(0x2a2a2a, { metal: 0.8, rough: 0.4 }), 2.3, 0.75, spitZ));
  const spit = new THREE.Group(); spit.position.set(0, spitY, spitZ); A.add(spit);
  spit.add(mesh(G('cyl', 0.03, 0.03, 5.0, 8), M(0x3a3a3a, { metal: 1, rough: 0.35 }), 0, 0, 0, { rz: Math.PI / 2 }));
  const roast = P.roastPig(1.0); spit.add(roast);
  for (const sx of [-1, 1]) spit.add(mesh(G('cyl', 0.05, 0.05, 0.04, 4), M(0x2a2a2a, { metal: 1 }), sx * 0.95, 0, 0, { rz: Math.PI / 2 })); // spit forks
  const pulley = mesh(G('cyl', 0.22, 0.22, 0.06, 20), M(0x5a4a3a, { tex: ['planks', 0.3, 0.3] }), 2.5, 0, 0, { rz: Math.PI / 2 }); spit.add(pulley);
  const crank = new THREE.Group(); crank.position.set(2.6, 0, 0); spit.add(crank);
  crank.add(mesh(G('box', 0.05, 0.45, 0.05), M(0x3a3a3a, { metal: 1 }), 0, -0.2, 0));
  const handle = mesh(G('cyl', 0.03, 0.03, 0.22, 8), M(0x6a4a2a), 0.1, -0.42, 0, { rz: Math.PI / 2 }); crank.add(handle);
  const drip = FX.particles({ count: 26, box: [1.2, 0.9, 0.3], center: [0, 0.35, spitZ], mode: 'fall', color: 0xd8a040, size: 0.03, opacity: 0.8, seed: 19, speed: 1.5 }); // fat drips A.add(drip); A.reg(drip);
  // dog wheel on the right wall, belt to the spit pulley
  const wheel = P.dogWheel(0.95); wheel.position.set(4.6, 2.5, fpz + 0.9); wheel.rotation.y = 0; A.add(wheel);
  A.add(mesh(G('box', 0.3, 0.3, 1.2), M(0x5a3a22, { tex: ['planks', 1, 0.3] }), 4.6, 2.5, fpz + 0.5));
  const belt = [];
  const pa = V(4.6, 2.5, fpz + 0.9 + 0.55), pb = V(2.5, spitY, spitZ);
  for (const off of [0.2, -0.2]) {
    const a = pa.clone().add(V(0, off, 0)), b = pb.clone().add(V(0, off, 0)), len = a.distanceTo(b);
    const m = mesh(G('box', len, 0.02, 0.04), M(0x5a3a1a, { rough: 0.8 }), (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, { rz: Math.atan2(b.y - a.y, b.x - a.x) });
    A.add(m); belt.push(m);
  }
  const dog = C.turnspitDog(); dog.root.scale.setScalar(1.15); A.add(dog.root);
  // kitchen life
  const pots = new THREE.Group();
  pots.add(mesh(G('box', 6, 0.08, 0.08), M(0x3a3a3a, { metal: 0.8 }), 0, 0, 0));
  for (let i = 0; i < 9; i++) { const p = P.copperPot(0.9 + (i % 3) * 0.2); p.position.set(-2.6 + i * 0.65, -0.55, 0); p.rotation.x = Math.PI; pots.add(mesh(G('cyl', 0.01, 0.01, 0.3, 4), M(0x3a3a3a), -2.6 + i * 0.65, -0.15, 0)); pots.add(p); }
  for (const x of [-3, 3]) { pots.add(mesh(G('cyl', 0.012, 0.012, 2.3, 4), M(0x2a2a2a, { metal: 0.8 }), x, 1.15, 0)); for (let k = 0; k < 9; k++) pots.add(mesh(G('torus', 0.03, 0.008, 4, 8), M(0x2a2a2a, { metal: 0.8 }), x, 0.12 + k * 0.25, 0, { ry: k * 1.57, cast: false })); } // chains to the ceiling beam
  pots.add(mesh(G('box', 7, 0.3, 0.3), M(0x3a2414, { tex: ['planks', 3, 0.2] }), 0, 2.4, 0)); // ceiling beam
  for (let i = 0; i < 9; i++) pots.add(mesh(G('torus', 0.025, 0.006, 4, 8), M(0x2a2a2a, { metal: 0.8 }), -2.6 + i * 0.65, -0.02, 0, { cast: false })); // S-hooks
  pots.position.set(-3, 4.6, -1.5); A.add(pots);
  const t1 = P.table(3.6, 1.2, 0.9); at(t1, -4, 0, 0.5); A.add(t1);
  const t2 = P.table(3.0, 1.1, 0.9); at(t2, 1.5, 0, 2.2); A.add(t2);
  const r = rng(7);
  const veg = [0xd84030, 0xe8a030, 0x8ab040, 0xe8d050, 0x7a3a8a, 0xc88a4a];
  for (let i = 0; i < 22; i++) { const v = mesh(G('sphere', 0.08 + r() * 0.06, 10, 8), M(veg[i % veg.length], { rough: 0.5 }), -5.6 + r() * 3.2, 0.98, 0.1 + r() * 0.8); A.add(v); }
  for (let i = 0; i < 5; i++) { const br = mesh(G('sphere', 0.16, 12, 8), M(0xc88a4a, { rough: 0.8 }), 0.4 + i * 0.5, 1.02, 2.2 + (i % 2) * 0.3, { s: [1.5, 0.7, 1] }); A.add(br); }
  for (let i = 0; i < 6; i++) { const b = P.barrel(0.9); at(b, -7.6 + (i % 3) * 0.85, 0, -4 + Math.floor(i / 3) * 0.9); A.add(b); }
  for (let i = 0; i < 6; i++) { const s = P.sack(); at(s, 6.6 + (i % 2) * 0.6, 0, 2 + Math.floor(i / 2) * 0.7); A.add(s); }
  const cauldron = grp(mesh(G('sphere', 0.6, 20, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0x2a2a2a, { metal: 0.7, rough: 0.5 }), 0, 0.6, 0), mesh(G('circle', 0.58, 20), M(0x8a6a3a, { rough: 0.2 }), 0, 0.58, 0, { rx: -Math.PI / 2 }));
  at(cauldron, -5.6, 0, -3.2); A.add(cauldron);
  const fire2 = FX.fire({ width: 0.8, intensity: 14, distance: 6, embers: 15, cores: 4, light: true }); fire2.position.set(-5.6, 0.05, -3.2); A.add(fire2); A.reg(fire2);
  const steam = FX.smoke(V(-5.6, 0.7, -3.2), { count: 10, height: 2.5, size: 0.5, opacity: 0.22, color: 0xe8e8e8, wind: 0.3, speed: 0.2 }); A.add(steam); A.reg(steam);
  for (let i = 0; i < 8; i++) { const h = mesh(G('cone', 0.12, 0.5, 6), M([0x6a8a3a, 0x8a7a3a, 0xa04a2a][i % 3], { rough: 0.9 }), -7 + i * 0.4, 5.4, 3, { rx: Math.PI }); A.add(h); }
  for (let i = 0; i < 3; i++) { const w = mesh(G('plane', 1.2, 1.8), M(0xffe8c8, { emissive: 0xffe0b0, ei: 0.9 }), -8.95, 4, -3 + i * 3, { ry: Math.PI / 2, cast: false }); A.add(w); }
  const cooks = [C.cook(0), C.cook(1), C.cook(2)];
  cooks.forEach((c) => A.add(c.root));
  const knifeM = M(0xd0d0d8, { metal: 1, rough: 0.3 });
  cooks.forEach((c) => { c.armR.hand.add(mesh(G('box', 0.03, 0.25, 0.01), knifeM, 0, -0.15, 0.04)); });
  const boy = C.turnspitBoy(); A.add(boy.root);
  const sweat = []; for (let i = 0; i < 3; i++) { const d = mesh(G('sphere', 0.012, 8, 6), M(0xbfe8ff, { rough: 0.05, transparent: true, opacity: 0.8 }), 0, 0, 0, { cast: false }); A.add(d); sweat.push(d); }
  hemi(A.scene, 0x8a6a4a, 0x2a1408, 0.55);
  const winL = new THREE.SpotLight(0xffe8c8, 30, 20, 0.6, 0.8, 1.5); winL.position.set(-8.5, 4.5, 0); winL.target.position.set(-3, 0, 0.5); A.add(winL); A.add(winL.target);
  const dust = FX.particles({ count: 250, box: [16, 6, 12], center: [0, 3, 0], mode: 'drift', color: 0xffd8a0, size: 0.03, opacity: 0.6, additive: true, seed: 41 }); A.add(dust); A.reg(dust);
  const xray = new THREE.SpotLight(0xfff0d0, 0, 12, 0.45, 0.5, 1.3); xray.position.set(3.4, 5.5, 0); xray.target.position.copy(wheel.position); A.add(xray); A.add(xray.target);

  const shots = [
    { a: 0, b: 13, cam: path([[7, 4.5, 5.5], [3, 3.0, 4.5], [-1, 2.2, 3.5]], [[-2, 1.5, -2], [-1, 1.4, -3], [0, 1.4, -5]], 44) },
    { a: 13, b: 27, cam: path([[-2.4, 1.9, spitZ + 3.6], [0.2, 1.7, spitZ + 2.9], [1.6, 1.7, spitZ + 3.1]], [[0, spitY, spitZ], [0.2, spitY, spitZ], [0.8, spitY, spitZ]], 34) },
    { a: 27, b: 39, cam: path([[0.6, 1.5, spitZ + 2.6], [2.2, 1.3, spitZ + 2.1]], [[1.6, 1.2, spitZ], [2.9, 1.1, spitZ + 0.3]], 34) },
    { a: 39, b: 50, cam: path([[2.0, 1.6, spitZ + 3.6], [1.8, 2.6, spitZ + 4.6], [3.0, 2.4, spitZ + 3.6]], [[2.5, 1.4, spitZ], [3.4, 2.0, spitZ - 0.2], [4.6, 2.4, fpz + 0.9]], 38) },
    { a: 50, b: 60, cam: path([[4.0, 2.4, fpz + 3.4], [4.9, 2.3, fpz + 2.9]], [[4.6, 2.2, fpz + 0.9], [4.6, 2.1, fpz + 0.9]], 34) },
  ];

  return {
    scene: A.scene, camera: A.camera,
    post: { bloom: 0.6, threshold: 0.85, vignette: 0.42, sat: 1.12, contrast: 1.06, tint: [1.08, 0.98, 0.88] },
    update(lt) {
      A.tick(lt);
      const dogOn = lt >= 44.5;
      const spin = dogOn ? lt * 2.4 : lt * 1.3;
      spit.rotation.x = spin;
      wheel.userData.wheel.rotation.z = dogOn ? -lt * 2.4 * (0.22 / 0.95) * 1.0 : -lt * 1.3 * 0.23;
      xray.intensity = 120 * ss(39.5, 41, lt);
      // cooks chopping / walking
      cooks.forEach((c, i) => {
        rest(c);
        if (i < 2) { at(c.root, -4.6 + i * 1.3, 0, 1.45, Math.PI); c.chest.rotation.x = 0.25; c.armR.sh.rotation.x = -1.0 + Math.abs(Math.sin(lt * 7 + i)) * -0.4; c.armR.el.rotation.x = -0.8; c.armL.sh.rotation.x = -0.9; c.armL.el.rotation.x = -0.7; setFace(c, { mouth: 'smile', lid: 0.2 }); }
        else { const u = lt * 0.25, x = Math.sin(u) * 4; const tv = 4 * (2 * Math.floor(u / Math.PI) + ((u % Math.PI) < Math.PI / 2 ? Math.sin(u % Math.PI) : 2 - Math.sin(u % Math.PI))); at(c.root, x, 0, 3.6, Math.cos(u) > 0 ? Math.PI / 2 : -Math.PI / 2); walkDist(c, tv, 0.8 * Math.min(1, Math.abs(Math.cos(u)) * 3)); c.armL.sh.rotation.x = -1.2; c.armR.sh.rotation.x = -1.2; setGrip(c, 'L', 0.8); setGrip(c, 'R', 0.8); }
        idle(c, lt + i, 0.5);
      });
      // boy at the crank
      rest(boy);
      crank.rotation.x = 0;
      if (lt < 44.5) {
        // standing beside the pillar (in the open), both hands on the crank handle; arms follow it round
        at(boy.root, 3.18, 0, spitZ + 0.78, -2.45);
        boy.chest.rotation.x = 0.18;
        A.scene.updateMatrixWorld(true);
        const hp = handle.getWorldPosition(new THREE.Vector3());
        reachArm(boy, 'R', hp.clone().add(V(0.06, 0, 0)), [-0.5, -1, 0.5]); reachArm(boy, 'L', hp.clone().add(V(-0.06, 0, 0)), [0.5, -1, 0.5]);
        setGrip(boy, 'R', 1); setGrip(boy, 'L', 1);
        const sigh = ss(32, 32.5, lt) * (1 - ss(33.5, 34.5, lt));
        setFace(boy, { lid: 0.55 + sigh * 0.3, brow: -0.7, mouth: sigh > 0.3 ? 'o' : 'frown' });
        boy.head.rotation.x = 0.1 + sigh * 0.2;
        if (lt > 30 && lt < 38) lookAtWorld(boy, A.camera.position, 0.5);
      } else {
        const off = ease.inOut(clamp((lt - 44.5) / 3));
        at(boy.root, lerp(3.18, 6.0, off), 0, spitZ + lerp(0.78, 2.0, off), lerp(-2.45, 0.4, off));
        if (lt < 47.5) walkDist(boy, off * 3.1, 0.8 * (1 - off * 0.5));
        setFace(boy, { mouth: 'grin', lid: 0 });
        boy.armL.sh.rotation.z = 0.5; boy.armR.sh.rotation.z = -0.5;
      }
      sweat.forEach((d, i) => { const l = (lt * 0.8 + i / 3) % 1; const hp = boy.head.getWorldPosition(new THREE.Vector3()); d.position.set(hp.x + (i - 1) * 0.08, hp.y + 0.2 - l * 0.25, hp.z + 0.12); d.visible = lt < 44.5; });
      // dog in the wheel
      dog.root.visible = dogOn;
      if (dogOn) {
        const pop = ease.outBack(clamp((lt - 44.5) / 0.4));
        dog.root.position.set(4.6, 2.5 - 0.95 + 0.04, fpz + 0.9); dog.root.rotation.y = Math.PI / 2; dog.root.scale.setScalar(1.15 * pop);
        dogRun(dog, lt * 11, 1);
        const look = ss(52.5, 53, lt) * (1 - ss(56, 57, lt));
        dog.neck.rotation.y = -look * 0.9;
        dog.tongue.scale.z = 1.4 + Math.sin(lt * 8) * 0.2;
      }
      runShots(shots, lt, A.camera);
      if (lt > 44.5 && lt < 45.0) A.camera.position.y += Math.sin((lt - 44.5) * 40) * 0.02;
      return { flash: lt > 39 && lt < 39.15 ? 0.25 : 0, post: lt >= 39.5 && lt < 44.5 ? { tint: [0.9, 0.98, 1.08], sat: 0.8 } : lt >= 13 && lt < 27 ? { exposure: 0.62, threshold: 0.97, bloom: 0.35 } : {} };
    },
  };
}
