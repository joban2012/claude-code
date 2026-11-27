// SCENE 8 — THE LAMPLIGHTER (7:05–8:00), local time 0..55
import * as THREE from 'three';
import { base, sun, hemi, runShots, path, V, victorianStreet, townsfolk, walker, P, FX, M, G, mesh, grp, at, rest, walk, idle, setFace, rng, clamp, ss, ease, lerp } from './common.js';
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
  for (let i = 0; i < 16; i++) { const tf = townsfolk(700 + i, 'victorian'); const off = (r() - 0.5) * 4; A.reg(A.add(walker(tf, [[-50, 0, off], [50, 0, off], [50, 0, off + 0.8], [-50, 0, off + 0.8]], 0.9 + r() * 0.3, r()))); }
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
  ll.props.ladder.visible = true;
  const flameL = new THREE.PointLight(0xffa040, 2, 4, 2); A.add(flameL);
  const glints = FX.particles({ count: 60, box: [0.4, 0.6, 0.4], center: [0, 0, 0], mode: 'ember', color: 0xffc060, size: 0.04, additive: true, seed: 71, speed: 1.4 }); A.add(glints);

  const skyA = { top: new THREE.Color(0x2a3a7a), mid: new THREE.Color(0xf0a070), bot: new THREE.Color(0xd88a6a), fog: new THREE.Color(0xd88a6a) };
  const skyB = { top: new THREE.Color(0x050818), mid: new THREE.Color(0x1a2448), bot: new THREE.Color(0x141a34), fog: new THREE.Color(0x141a34) };
  const lpos = (l) => l.position.clone();
  const stand = (l) => V(l.position.x - 0.7, 0.22, l.position.z - 0.2);
  const shots = [
    { a: 0, b: 12, cam: path([[-60, 22, -30], [-30, 14, -16], [-6, 9, -2]], [[40, 8, 0], [60, 8, 0], [90, 6, 0]], 42) },
    { a: 12, b: 26, cam: (u, s) => { const p = llPos(12 + s); return { pos: V(p.x + 3.4 - u * 1.0, 1.5, p.z + 3.4), look: V(p.x, 1.3, p.z), fov: 36 }; }, ease: (u) => u },
    ...main.map((l, i) => ({ a: [26, 30.6, 35.4][i], b: [30.6, 35.4, 39][i], cam: (u) => { const p = lpos(l); const sd = i === 1 ? -1 : 1; return { pos: V(p.x + sd * 4.0 + u * sd * -0.6, 2.1 + u * 0.3, p.z + 5.4), look: V(p.x - 0.3, 3.2, p.z), fov: 42 }; } })),
    { a: 39, b: 49, cam: path([[main[2].position.x + 4, 2.2, 2.5], [main[2].position.x + 12, 3.2, 1.0], [main[2].position.x + 26, 5, 0]], [[main[2].position.x - 30, 2.5, -1], [main[2].position.x - 40, 2.5, -1], [main[2].position.x - 60, 2, 0]], 40) },
    { a: 49, b: 55, cam: path([[40, 18, 30], [20, 34, 40]], [[-10, 2, 0], [-20, 0, 0]], 44) },
  ];
  function llPos(t) { const a = stand(main[0]); return V(lerp(a.x - 14, a.x, clamp((t - 12) / 14)), 0.22, -5.0); }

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
      st.lamps.forEach((l) => { const t0 = ign.get(l); const on = ss(t0, t0 + 0.25, lt); l.userData.glass.emissiveIntensity = on * 6 + (lt > t0 && lt < t0 + 0.15 ? 6 : 0); l.userData.on = on; });
      const cp = A.camera.position;
      st.lamps.filter((l) => l.userData.on > 0).sort((a, b) => a.position.distanceToSquared(cp) - b.position.distanceToSquared(cp)).slice(0, 4).forEach((l, i) => { lights[i].position.copy(l.position).add(V(0, 3.9, 0)); lights[i].intensity = 14 * l.userData.on; });
      for (let i = 0; i < 4; i++) if (!st.lamps.some((l) => l.userData.on > 0)) lights[i].intensity = 0;
      birds.forEach((b, i) => { const a = lt * 0.12 + i * 0.4; b.position.set(-20 + ((lt * 3 + i * 9) % 80), 20 + Math.sin(i) * 3, -8 + i); b.rotation.y = Math.PI / 2; flap(b, lt + i); b.visible = lt < 40; });
      // lamplighter
      rest(ll);
      let p, ry = Math.PI / 2, reach = 0;
      if (lt < 26) { p = llPos(lt); walk(ll, lt * 4.2, lt < 12 ? 0 : 0.85); }
      else { const i = lt < 30.6 ? 0 : lt < 35.4 ? 1 : 2; p = stand(main[i]); ry = Math.PI / 2 + 0.35; const t0 = mainT[i]; reach = ss(t0 - 1.4, t0 - 0.4, lt) * (1 - ss(t0 + 0.6, t0 + 1.4, lt)); }
      if (lt >= 39) { p = stand(main[2]).add(V(1.5 + (lt - 39) * 1.1, 0, 0)); ry = Math.PI / 2; walk(ll, lt * 4.2, 0.85); }
      at(ll.root, p.x, p.y, p.z, ry);
      ll.props.ladder.visible = true;
      if (reach > 0) { ll.armR.sh.rotation.x = -2.5 * reach - 0.3 * (1 - reach); ll.armR.el.rotation.x = -0.1; ll.head.rotation.x = -0.5 * reach; ll.props.pole.rotation.z = -0.32 * reach; setFace(ll, { mouth: 'smile', look: [0, 1] }); }
      else { ll.armR.sh.rotation.x = -0.3; ll.armR.el.rotation.x = -0.6; setFace(ll, { mouth: 'smile', lid: 0.15 }); }
      ll.props.flame.getWorldPosition(flameL.position); flameL.intensity = 2.5;
      glints.position.copy(flameL.position); glints.userData.update(lt);
      glints.visible = reach > 0.8;
      ll.props.flameM.emissiveIntensity = 6 + Math.sin(lt * 15) * 1;
      idle(ll, lt, 0.4);
      sunL.userData.focus(V(p.x, 0, p.z), lt < 12 || lt > 49 ? 40 : 10);
      runShots(shots, lt, A.camera);
      return { post: { exposure: lerp(1.0, 1.15, n), tint: [lerp(1.04, 0.95, n), lerp(0.98, 0.98, n), lerp(0.95, 1.08, n)] } };
    },
  };
}
