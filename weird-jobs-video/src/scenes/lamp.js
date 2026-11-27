// SCENE 8 — THE LAMPLIGHTER (7:05–8:00), local time 0..55
import * as THREE from 'three';
import { base, sun, hemi, runShots, path, V, victorianStreet, townsfolk, crowdLoops, P, FX, M, G, mesh, grp, at, rest, walk, walkDist, idle, setFace, setGrip, reachArm, rng, clamp, ss, ease, lerp } from './common.js';
import * as C from './cast.js';
import { lookAtWorld, makeBird, flap } from '../characters.js';

export function lamp(ctx) {
  const A = base(ctx, { fog: 0xd88a6a, fogDensity: 0.006, env: 0.35 });
  const sk = FX.sky({ top: 0x2a3a7a, mid: 0xf0a070, bot: 0xd88a6a, sunDir: [1, 0.05, 0.05], sunCol: 0xffa060, sunSize: 2.5, glow: 1.2, clouds: 0.5, cloudCol: 0xf0a090, stars: 0 }); A.add(sk);
  const sunL = sun(A.scene, { color: 0xffa060, intensity: 2.6, dir: [1, 0.22, 0.15], size: 30 });
  const hm = hemi(A.scene, 0xa080c0, 0x4a3030, 0.9);
  const st = victorianStreet(8, { len: 90, surround: { count: 1200 } }); A.add(st.group);
  st.chimneys.slice(0, 24).forEach((c, i) => A.reg(A.add(FX.smoke(c, { seed: i, height: 7, size: 1, opacity: 0.22, color: 0x8a6a6a }))));
  const birds = []; for (let i = 0; i < 9; i++) { const b = makeBird(0x1a1418); b.scale.setScalar(1.8); A.add(b); birds.push(b); }
  const r = rng(5);
  crowdLoops((o) => A.add(o), (o) => A.reg(o), [{ a0: -52, a1: 52, l1: 0.9, l2: 1.8, axis: 'x', n: 6 }, { a0: -52, a1: 52, l1: 2.5, l2: 3.3, axis: 'x', n: 5 }], { era: 'victorian', seed: 700, speed: 0.95 });
  // far-sidewalk dressing: benches, planters, crates, a parked cart
  for (let i = 0; i < 9; i++) { const x = -40 + i * 10 + r() * 2; const pr = [P.bench(), P.pottedPlant(i + 40, 1.1), P.crateStack(i + 50), P.barrel(0.85)][i % 4]; at(pr, x, 0.22, 5.9, i % 4 === 0 ? Math.PI : 0); A.add(pr); }
  { const ct = P.cart(); at(ct, 18, 0, 3.6, Math.PI / 2 + 0.1); A.add(ct); }
  // lamps: ignition times
  const near = st.lamps.filter((l) => l.position.z < 0).sort((a, b) => a.position.x - b.position.x);
  let k0 = near.findIndex((l) => l.position.x > -10); if (k0 < 0) k0 = 2;
  const main = [near[k0], near[k0 + 1], near[k0 + 2]];
  const mainT = [27.6, 32.6, 37.4];
  const ign = new Map();
  st.lamps.forEach((l) => { const d = Math.abs(l.position.x - main[2].position.x) + (l.position.z > 0 ? 7 : 0); ign.set(l, 39.4 + d / 14 * 0.9); });
  main.forEach((l, i) => ign.set(l, mainT[i]));
  const lights = []; for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffb860, 0, 14, 1.5); A.add(l); lights.push(l); }
  const ll = C.lamplighter(); A.add(ll.root);
  A.add(ll.props.ladder); A.add(ll.props.pole);
  const flameL = new THREE.PointLight(0xffa040, 2, 4, 2); A.add(flameL);
  const glints = FX.particles({ count: 60, box: [0.4, 0.6, 0.4], center: [0, 0, 0], mode: 'ember', color: 0xffc060, size: 0.04, additive: true, seed: 71, speed: 1.4 }); A.add(glints);

  const skyA = { top: new THREE.Color(0x2a3a7a), mid: new THREE.Color(0xf0a070), bot: new THREE.Color(0xd88a6a), fog: new THREE.Color(0xd88a6a) };
  const skyB = { top: new THREE.Color(0x050818), mid: new THREE.Color(0x1a2448), bot: new THREE.Color(0x141a34), fog: new THREE.Color(0x141a34) };
  const lpos = (l) => l.position.clone();
  const stand = (l) => V(l.position.x - 0.8, 0.22, l.position.z + 0.95); // street side: the pole reads as a clear diagonal into the lantern
  const shots = [
    { a: 0, b: 12, cam: path([[-60, 22, -30], [-30, 14, -16], [-6, 9, -2]], [[40, 8, 0], [60, 8, 0], [90, 6, 0]], 42) },
    { a: 12, b: 26, cam: (u, s) => { const p = llPos(12 + s); return { pos: V(p.x + 3.4 - u * 1.0, 1.5, p.z + 3.4), look: V(p.x, 1.3, p.z), fov: 36 }; }, ease: (u) => u },
    ...main.map((l, i) => ({ a: [26, 30.6, 35.4][i], b: [30.6, 35.4, 39][i], cam: (u) => { const p = lpos(l); const c = [[4.0, 2.1, 5.4], [2.6, 1.4, 3.6], [5.2, 2.7, 6.2]][i]; return { pos: V(p.x + c[0] - u * 0.6, c[1] + u * 0.3, p.z + c[2]), look: V(p.x - 0.4, 2.7, p.z + 0.3), fov: 42 }; } })),
    { a: 39, b: 49, cam: path([[main[2].position.x + 4, 2.2, 2.5], [main[2].position.x + 12, 3.2, 1.0], [main[2].position.x + 26, 5, 0]], [[main[2].position.x - 30, 2.5, -1], [main[2].position.x - 40, 2.5, -1], [main[2].position.x - 60, 2, 0]], 40) },
    { a: 49, b: 55, cam: path([[40, 18, 30], [20, 34, 40]], [[-10, 2, 0], [-20, 0, 0]], 44) },
  ];
  function llPos(t) { const a = stand(main[0]); return V(lerp(a.x - 14, a.x, clamp((t - 12) / 14)), 0.22, -5.2); }

  return {
    scene: A.scene, camera: A.camera,
    post: { bloom: 0.7, threshold: 0.75, vignette: 0.38, sat: 1.12, contrast: 1.05, tint: [1.04, 0.98, 0.95] },
    update(lt) {
      A.tick(lt);
      // dusk progression
      const n = ss(14, 50, lt);
      const u = sk.userData.u;
      u.top.value.lerpColors(skyA.top, skyB.top, n); u.mid.value.lerpColors(skyA.mid, skyB.mid, n); u.bot.value.lerpColors(skyA.bot, skyB.bot, n);
      u.sunSize.value = 2.5 * (1 - n); u.glow.value = 1.2 * (1 - n) + 0.1; u.stars.value = ss(38, 50, lt) * 1.2; u.time.value = lt;
      A.scene.fog.color.lerpColors(skyA.fog, skyB.fog, n); A.scene.background.copy(A.scene.fog.color);
      sunL.intensity = 2.6 * (1 - n) + 0.35; sunL.color.lerpColors(new THREE.Color(0xffa060), new THREE.Color(0x6a80d0), n);
      hm.intensity = lerp(0.9, 0.35, n); hm.color.lerpColors(new THREE.Color(0xa080c0), new THREE.Color(0x3a4a8a), n);
      P.WIN.cool.emissiveIntensity = ss(30, 52, lt) * 1.6;
      // lamps
      st.lamps.forEach((l) => { const t0 = ign.get(l); const on = ss(t0, t0 + 0.25, lt); l.userData.glass.emissiveIntensity = on * 1.6; l.userData.on = on; });
      const cp = A.camera.position;
      st.lamps.filter((l) => l.userData.on > 0).sort((a, b) => a.position.distanceToSquared(cp) - b.position.distanceToSquared(cp)).slice(0, 4).forEach((l, i) => { lights[i].position.copy(l.position).add(V(0, 3.9, 0)); lights[i].intensity = 14 * l.userData.on; });
      for (let i = 0; i < 4; i++) if (!st.lamps.some((l) => l.userData.on > 0)) lights[i].intensity = 0;
      birds.forEach((b, i) => { const a = lt * 0.12 + i * 0.4; b.position.set(-20 + ((lt * 3 + i * 9) % 80), 20 + Math.sin(i) * 3, -8 + i); b.rotation.y = Math.PI / 2; flap(b, lt + i); b.visible = lt < 40; });
      // lamplighter
      rest(ll);
      const lad = ll.props.ladder, pole = ll.props.pole.userData;
      let p, ry = Math.PI / 2, reach = 0, lampI = -1;
      const walkSpeed = 1.0;
      if (lt < 26) { p = llPos(lt); walkDist(ll, (p.x - llPos(12).x), lt < 12 ? 0 : 0.85); }
      else if (lt < 39) { lampI = lt < 30.6 ? 0 : lt < 35.4 ? 1 : 2; p = stand(main[lampI]); ry = Math.atan2(0.8, -0.95); const t0 = mainT[lampI]; reach = ss(t0 - 1.4, t0 - 0.4, lt) * (1 - ss(t0 + 0.6, t0 + 1.4, lt)); }
      else { p = stand(main[2]).add(V(1.5 + (lt - 39) * walkSpeed, 0, -0.3)); walkDist(ll, (lt - 39) * walkSpeed, 0.85); }
      at(ll.root, p.x, p.y, p.z, ry);
      ll.root.updateMatrixWorld(true);
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(ll.root.quaternion), up = V(0, 1, 0), right = new THREE.Vector3().crossVectors(fwd, up).normalize();
      if (lampI < 0) {
        // walking: ladder over the left shoulder, steadied by the left hand; pole upright in the right hand
        const sh = ll.armL.sh.getWorldPosition(new THREE.Vector3()).add(V(0, 0.09, 0));
        const axis = fwd.clone().multiplyScalar(Math.cos(0.22)).addScaledVector(up, Math.sin(0.22));
        const bottom = sh.clone().addScaledVector(axis, -1.55);
        lad.position.copy(bottom); lad.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().negate().cross(axis).normalize(), axis, up.clone().negate().cross(axis).normalize().cross(axis)));
        reachArm(ll, 'L', sh.clone().addScaledVector(axis, 0.45).add(V(0, -0.08, 0)), [0.8, -1, -0.3]); setGrip(ll, 'L', 1);
        const pb = new THREE.Vector3(-0.28, 0.72, 0.18).applyMatrix4(ll.root.matrixWorld);
        pole.set(pb, pb.clone().add(V(0, 2.3, 0)).addScaledVector(fwd, 0.45));
        reachArm(ll, 'R', pole.at(0.3), [-0.8, -1, -0.2]); setGrip(ll, 'R', 1);
        setFace(ll, { mouth: 'smile', lid: 0.15 });
      } else {
        // at the post: ladder leans against the crossbar, feet on the pavement
        const lp = main[lampI].position;
        const feet = V(lp.x, 0.22, lp.z - 1.0), top = V(lp.x, 3.28, lp.z - 0.06);
        const axis = top.clone().sub(feet).normalize();
        lad.position.copy(feet); lad.quaternion.setFromUnitVectors(up, axis);
        // both hands near the bottom of the pole; the flame end goes up into the lantern
        const base = new THREE.Vector3(0.04, 1.02, 0.32).applyMatrix4(ll.root.matrixWorld);
        const mouth = V(lp.x, lp.y + 3.62, lp.z);
        const rest2 = base.clone().add(V(0, 2.2, 0)).addScaledVector(fwd, 0.5);
        pole.set(base, rest2.lerp(mouth, reach));
        C.holdPole(ll, ll.props.pole, 0.42);
        ll.head.rotation.x = -0.5 * reach; setFace(ll, { mouth: 'smile', look: [0, reach] });
      }
      pole.tip.getWorldPosition(flameL.position); flameL.position.y += 0.08; flameL.intensity = 2.0;
      glints.position.copy(flameL.position); glints.userData.update(lt);
      glints.visible = reach > 0.8;
      ll.props.flameM.emissiveIntensity = 1.4 + Math.sin(lt * 15) * 0.2;
      idle(ll, lt, 0.4);
      sunL.userData.focus(V(p.x, 0, p.z), lt < 12 || lt > 49 ? 40 : 10);
      runShots(shots, lt, A.camera);
      return { post: { exposure: lerp(1.0, 1.15, n), tint: [lerp(1.04, 0.95, n), lerp(0.98, 0.98, n), lerp(0.95, 1.08, n)] } };
    },
  };
}
