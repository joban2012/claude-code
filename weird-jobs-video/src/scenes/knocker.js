// SCENE 3 — THE KNOCKER-UP (1:55–2:55), local time 0..60
import * as THREE from 'three';
import { base, sun, hemi, runShots, path, V, victorianStreet, room, P, FX, M, G, mesh, grp, at, rest, walk, walkDist, idle, setFace, setGrip, reachArm, rng, clamp, ss, ease, lerp } from './common.js';
import * as C from './cast.js';
import { lookAtWorld } from '../characters.js';

export function knocker(ctx) {
  const A = base(ctx, { fog: 0x6a7686, fogDensity: 0.03, env: 0.2 });
  const sk = FX.sky({ top: 0x3a4658, mid: 0x6a7686, bot: 0x6a7686, glow: 0.1 }); A.add(sk);
  const dawn = sun(A.scene, { color: 0x9ab0d0, intensity: 0.9, dir: [-1, 0.8, 0.4], size: 25 });
  hemi(A.scene, 0x8a9ab8, 0x2a2a30, 0.7);
  const st = victorianStreet(3, { len: 80 }); A.add(st.group);
  P.WIN.cool.emissiveIntensity = 0;
  const fog = FX.fogBank({ count: 60, color: 0xaab4c4, opacity: 0.35, box: [160, 2.5, 30], size: 10, y: 0.6 }); A.add(fog); A.reg(fog);
  st.chimneys.slice(0, 20).forEach((c, i) => A.reg(A.add(FX.smoke(c, { seed: i, height: 7, size: 1, opacity: 0.25, color: 0x8a8a90 }))));
  st.factories.forEach((f) => f.userData.stacks.forEach((p, i) => A.reg(A.add(FX.smoke(p.clone().applyMatrix4(f.matrixWorld.compose(f.position, f.quaternion, f.scale)), { seed: 40 + i, height: 18, size: 3, opacity: 0.45, color: 0x4a4a50, speed: 0.06, wind: 6 })))));
  const lampLights = [];
  for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xffc070, 8, 12, 1.6); A.add(l); lampLights.push(l); }
  // pick a house on the near side close to x=0
  const house = st.houses.filter((h) => h.position.z < 0).sort((a, b) => Math.abs(a.position.x) - Math.abs(b.position.x))[0];
  const hw = house.userData.size.w, wn = Math.max(1, Math.round(hw / 2.2));
  const winPos = V(house.position.x - hw / 2 + (wn - 0.5) * hw / wn, 2.8 + 2.8 * 0.52, house.position.z + 3.02);
  const winLight = new THREE.PointLight(0xffd090, 0, 4, 2); winLight.position.copy(winPos).add(V(0, 0, -0.5)); A.add(winLight);
  const ku = C.knockerUp(); A.add(ku.root); A.add(ku.props.pole);
  const peas = []; for (let i = 0; i < 3; i++) { const p = mesh(G('sphere', 0.035, 10, 8), M(0x6ab030, { rough: 0.4 }), 0, 0, 0); A.add(p); peas.push(p); }
  const mill = []; for (let i = 0; i < 6; i++) { const w = C.knockerUp(); A.add(w.root); mill.push(w); }

  // Bedroom
  const B = base(ctx, { bg: 0x101418, env: 0.2 });
  B.add(room(5.5, 4.5, 3, { wall: 'wallpaper', floor: 'planks' }));
  const bs = C.bedWithSleeper(); at(bs.group, -0.6, 0, -0.9, 0); B.add(bs.group);
  const stand = grp(mesh(G('box', 0.5, 0.6, 0.45), M(0x5a3a22, { tex: ['planks', 0.5, 0.5] }), 0, 0.3, 0)); at(stand, 0.45, 0, -1.8); B.add(stand);
  const cd = P.candle(0); cd.position.set(0.45, 0.6, -1.8); B.add(cd);
  const wardrobe = mesh(G('box', 1.2, 2.2, 0.6), M(0x4a2e1a, { tex: ['planks', 1, 1] }), 2.0, 1.1, -1.9); B.add(wardrobe);
  const frame = grp(mesh(G('box', 0.7, 0.55, 0.04), M(0xc8a040, { metal: 0.8, rough: 0.4 })), mesh(G('box', 0.6, 0.45, 0.02), M(0x5a7a8a), 0, 0, 0.02)); frame.position.set(-0.6, 2.1, -2.22); B.add(frame);
  const bwin = mesh(G('box', 1.0, 1.3, 0.04), M(0x40506a, { emissive: 0x6a7a9a, ei: 0.8 }), 1.6, 1.7, 2.24, { cast: false }); // behind camera side not used
  const backWin = mesh(G('box', 0.9, 1.2, 0.04), M(0x40506a, { emissive: 0x7a8aaa, ei: 0.9 }), -2.73, 1.7, -0.6, { ry: Math.PI / 2, cast: false }); B.add(backWin);
  for (const [w, h, y, z] of [[0.08, 1.3, 1.7, -0.6], [0.08, 0.06, 1.7, -0.6]]) B.add(mesh(G('box', 0.06, h, w === 0.08 ? 0.06 : 0.9), M(0xe8e2d4), -2.72, y, z));
  const coolL = new THREE.SpotLight(0x9ab0ff, 25, 10, 0.6, 0.8, 1.5); coolL.position.set(-2.6, 1.8, -0.6); coolL.target.position.set(0, 0.6, -0.6); B.add(coolL); B.add(coolL.target);
  hemi(B.scene, 0x5a6a8a, 0x2a2018, 0.45);
  const bzz = FX.zzz(); B.add(bzz); B.reg(bzz);
  const q = FX.textSprite('?', { color: '#ffe8a0', size: 140 }); q.scale.multiplyScalar(0.42); B.add(q);
  const bpea = mesh(G('sphere', 0.035, 10, 8), M(0x6ab030, { rough: 0.4 }), 0, 0, 0); B.add(bpea);

  const kx = winPos.x - 0.4, kz = winPos.z + 2.0;
  const shotsA = [
    { a: 0, b: 7, cam: path([[-30, 9, 0], [-5, 5, 0.5], [40, 9, 1]], [[20, 4, 0], [50, 10, 0], [86, 17, 0]], 40) },
    { a: 7, b: 13, cam: (u) => ({ pos: V(lerp(70, 76, u), lerp(16, 17.6, u), lerp(2, 0.6, u)), look: V(86, 18.2, 0), fov: lerp(30, 24, u) }) },
  ];
  const shotsMid = [
    { a: 13, b: 17, cam: path([[-20, 3, 30], [-16, 6, 26]], [[-10, 10, -30], [-10, 14, -34]], 40) },
  ];
  const shotsC = [
    { a: 27, b: 33, cam: (u, s) => { const x = lerp(kx - 9, kx - 0.6, ease.inOut(u)); return { pos: V(x - 1.5, 1.4, kz + 4.2), look: V(x + 1.2, 1.8, kz - 1), fov: 34 }; } },
    { a: 33, b: 41, cam: path([[kx + 2.6, 1.0, kz + 2.4], [kx + 2.2, 1.0, kz + 2.0]], [[winPos.x - 0.2, 3.0, winPos.z], [winPos.x - 0.2, 3.2, winPos.z]], 38) },
    { a: 41, b: 52, cam: (u, s) => s < 7 ? { pos: V(kx + 4.2, 2.0, kz + 3.6), look: V(kx + 0.2, 2.7, kz - 1.0), fov: 40 } : { pos: V(kx + 1.0, 1.65, kz + 2.4), look: V(kx, 1.7, kz), fov: 32 }, ease: (u) => u },
  ];

  return {
    scene: A.scene, camera: A.camera,
    post: { bloom: 0.7, threshold: 0.7, vignette: 0.42, sat: 0.85, contrast: 1.04, tint: [0.95, 0.98, 1.06] },
    update(lt) {
      // ---------- bedroom (17..27, 52..60)
      if ((lt >= 17 && lt < 27) || lt >= 52) {
        B.tick(lt);
        const awake = lt >= 52;
        const k = awake ? ease.outBack(clamp((lt - 52.05) / 0.35)) : 0;
        bs.sit(clamp(k, 0, 1.08));
        const r = bs.rig;
        if (!awake) { setFace(r, { lid: 1, mouth: Math.sin(lt * 1.85) > 0 ? 'o' : 'flat' }); r.chest.scale.y = 1 + Math.sin(lt * 1.85) * 0.03; }
        else { setFace(r, { lid: 0, brow: -0.8, browY: 1, mouth: 'o', look: [Math.sin(lt * 3) * 0.6, 0.2] }); r.head.rotation.y = Math.sin((lt - 52) * 4) * 0.5 * (1 - clamp((lt - 55) / 2)); r.head.rotation.z = 0.2; r.armL.sh.rotation.z = 0.6; r.armR.sh.rotation.z = -0.6; r.armL.el.rotation.x = -0.8; r.armR.el.rotation.x = -0.8; }
        bzz.visible = !awake; bzz.position.set(-0.6, 1.25, -1.6);
        q.visible = awake && lt > 52.8; q.position.set(-0.55, 1.88 + Math.sin(lt * 5) * 0.03, -0.75); q.material.opacity = clamp((lt - 52.8) * 3);
        bpea.visible = awake; const pb = clamp((lt - 52) / 2.5); bpea.position.set(lerp(-2.4, 0.4, pb), 0.035 + Math.abs(Math.sin(pb * 9)) * 0.5 * (1 - pb), lerp(-0.6, 0.6, pb));
        let pos, look;
        if (!awake) { const u = ease.inOut((lt - 17) / 10); pos = V(lerp(2.2, 0.8, u), lerp(2.0, 1.45, u), lerp(2.6, 1.0, u)); look = V(-0.6, 0.75, -1.3); }
        else { const u = clamp((lt - 52) / 8); pos = V(0.95, 1.42, lerp(2.3, 2.0, u)); look = V(-0.6, 1.38, -0.9); if (lt < 52.6) pos.add(V(Math.sin(lt * 80) * 0.03, Math.cos(lt * 70) * 0.03, 0)); }
        B.camera.position.copy(pos); B.camera.lookAt(look);
        if (B.camera.fov !== 38) { B.camera.fov = 38; B.camera.updateProjectionMatrix(); }
        return { scene: B.scene, camera: B.camera, fade: lt < 27 ? Math.max(1 - ss(17, 17.35, lt), ss(26.6, 27, lt)) : 1 - ss(52, 52.12, lt), flash: lt > 52 && lt < 52.1 ? 0.3 : 0, post: { tint: [0.96, 0.98, 1.05], sat: 0.95 } };
      }
      // ---------- street
      A.tick(lt);
      const clockMin = lt < 7.8 ? 59 : 0, clockH = lt < 7.8 ? 4 : 5;
      st.clockTower.userData.faces.forEach((f) => f.userData.set(clockH, clockMin + (lt < 7.8 ? Math.min(0.99, lt / 7.8) : 0)));
      // lamp lights follow the nearest lamps to the camera
      const cp = A.camera.position;
      st.lamps.slice().sort((a, b) => a.position.distanceToSquared(cp) - b.position.distanceToSquared(cp)).slice(0, 3).forEach((lp, i) => lampLights[i].position.copy(lp.position).add(V(0, 3.9, 0)));
      // mill workers trudging (background life)
      // separate road lanes, same speed per lane, evenly spaced: nobody overlaps the knocker-up or each other
      mill.forEach((w, i) => { const lane = i % 2 ? 2.4 : 1.4, dir = i % 2 ? -1 : 1, d = lt * 1.1 + Math.floor(i / 2) * 40; const x = dir * (-60 + (d % 120)); at(w.root, x, 0, lane, dir > 0 ? Math.PI / 2 : -Math.PI / 2); rest(w); walkDist(w, d, 0.8); });
      // knocker-up
      rest(ku); ku.props.shooter.visible = false;
      let kpos = V(kx, 0.22, kz), kry = Math.PI;
      if (lt < 27) kpos = V(kx - 20, 0.22, kz);
      else if (lt < 33) { const u = ease.out((lt - 27) / 6); kpos = V(lerp(kx - 9, kx, u), 0.22, kz); kry = Math.PI / 2 + ss(31.0, 32.2, lt) * Math.PI / 2; walkDist(ku, 9 * u, 1 - ss(31.5, 32.4, lt)); }
      ku.root.position.copy(kpos); ku.root.rotation.y = kry; ku.root.updateMatrixWorld(true);
      const pole = ku.props.pole.userData;
      const base = new THREE.Vector3(0.06, 1.0, 0.3).applyMatrix4(ku.root.matrixWorld);
      // knock times (match the knock sounds in config.js): the tip lands on the glass at each one
      const knocks = [32.6, 32.95, 33.3, 36.0, 36.35];
      const tap = knocks.reduce((m, x) => Math.max(m, Math.max(0, 1 - Math.abs(lt - x) / 0.13)), 0);
      const glass = winPos.clone().add(V(0, 0, 0.012));
      if (lt < 31.6) {
        // carried over the shoulder, tip up and back
        pole.set(base, base.clone().add(V(0, 3.4, 0)).add(new THREE.Vector3(0, 0, -0.9).applyQuaternion(ku.root.quaternion)));
        C.holdPole(ku, ku.props.pole, 0.45);
      } else if (lt < 41) {
        const raise = ss(31.6, 32.45, lt);
        const away = glass.clone().add(V(0, -0.1, 0.16 * (1 - tap)));
        const carry = base.clone().add(V(0, 3.4, 0)).add(new THREE.Vector3(0, 0, -0.9).applyQuaternion(ku.root.quaternion));
        pole.set(base, carry.lerp(away, raise));
        C.holdPole(ku, ku.props.pole, 0.5);
        ku.head.rotation.x = -0.6; ku.chest.rotation.x = -0.06;
        winLight.intensity = 0;
      } else {
        // pea shooter: pole stands upright at his right side, held in the right hand
        const side = new THREE.Vector3(-0.32, 0, 0.12).applyQuaternion(ku.root.quaternion);
        const foot = kpos.clone().add(side); foot.y = 0.22;
        pole.set(foot, foot.clone().add(V(0, 4.1, 0)).add(side.clone().multiplyScalar(0.25)));
        reachArm(ku, 'R', pole.at(1.05), [-0.7, -1, -0.2]); setGrip(ku, 'R', 0.95);
        ku.props.shooter.visible = lt <= 48.5;
        if (lt <= 48.5) { ku.armL.sh.rotation.x = -1.6; ku.armL.sh.rotation.z = -0.5; ku.armL.el.rotation.x = -1.4; ku.head.rotation.x = -0.55; setGrip(ku, 'L', 0.9); setFace(ku, { lid: 0.4, brow: 0.3, mouth: 'o' }); }
        else { ku.head.rotation.x = -0.4; ku.legL.foot.rotation.x = -Math.max(0, Math.sin(lt * 9)) * 0.35; setFace(ku, { brow: 0.6, mouth: 'flat', look: [0, 1] }); }
      }
      if (lt < 41) setFace(ku, { lid: 0.2, mouth: lt > 31.6 ? 'flat' : 'smile', brow: 0.2, look: lt > 31.6 ? [0, 1] : [0, 0] });
      idle(ku, lt, 0.5);
      // peas: fired at 42, 44.2, 46.4; hit 0.9s later then drop
      const mouth = V(kx, 2.05, kz - 0.25);
      peas.forEach((p, i) => {
        const t0 = 42 + i * 2.2, u = (lt - t0) / 0.9;
        p.visible = lt > t0 && lt < t0 + 2.2;
        if (u <= 1) p.position.lerpVectors(mouth, winPos, u).add(V(0, Math.sin(u * Math.PI) * 0.6, 0));
        else { const d = lt - t0 - 0.9; p.position.set(winPos.x, winPos.y - 4.9 * d * d, winPos.z + 0.3 + d * 0.4); }
      });
      winLight.intensity = lt > 49 ? 3 * ss(49, 50, lt) : 0;
      dawn.userData.focus(lt < 13 ? V(0, 0, 0) : V(kx, 0, kz), lt < 13 ? 50 : 10);
      const shots = lt < 13 ? shotsA : lt < 17 ? shotsMid : shotsC;
      runShots(shots, lt, A.camera);
      const f = lt < 27 && lt >= 13 ? ss(16.6, 17, lt) : lt >= 27 ? 1 - ss(27, 27.35, lt) : 0;
      return { fade: f };
    },
  };
}
