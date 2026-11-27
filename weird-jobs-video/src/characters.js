// Stylized articulated characters (people and dogs) with pose helpers.
import * as THREE from 'three';
import { M, G, mesh, lathe, glowMat } from './mat.js';
import { clamp, lerp } from './util.js';

const SKINS = { fair: 0xf2c6a5, rosy: 0xe8b192, tan: 0xc98f66, brown: 0x9a6744, pale: 0xf5d3bd };

export function makeCharacter(o = {}) {
  const skin = M(SKINS[o.skin] ?? o.skin ?? SKINS.fair, { rough: 0.55 });
  const cheek = M(new THREE.Color(SKINS[o.skin] ?? o.skin ?? SKINS.fair).lerp(new THREE.Color(0xd06050), 0.25).getHex(), { rough: 0.5 });
  const shirt = M(o.shirt ?? 0x8a6a4a, { rough: 0.9, tex: ['fabric', 3, 3], normalScale: 0.6 });
  const pants = M(o.pants ?? 0x4a3a2c, { rough: 0.9, tex: ['fabric', 3, 3], normalScale: 0.6 });
  const coatM = o.coat ? M(o.coat, { rough: 0.85, tex: ['fabric', 4, 4], normalScale: 0.7 }) : null;
  const hairM = M(o.hair ?? 0x3a2416, { rough: 0.8 });
  const bootM = M(o.boots ?? 0x2a1c12, { rough: 0.5 });
  const dark = M(0x1a0f0c, { rough: 0.4 });
  const white = M(0xffffff, { rough: 0.25 });
  const pupilM = M(o.eyes ?? 0x2a1a10, { rough: 0.15 });
  const sleeveM = coatM ?? shirt;
  const bw = o.build ?? 1;           // body width
  const H = o.height ?? 1;           // overall scale
  const belly = o.belly ?? 0;

  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body); body.scale.setScalar(H);
  const hips = new THREE.Group(); hips.position.y = 0.9; body.add(hips);
  const chest = new THREE.Group(); hips.add(chest);

  // Torso
  const torsoProfile = [[0.001, -0.14], [0.2, -0.14], [0.205, 0.0], [0.19 + belly, 0.18], [0.2 + belly * 0.6, 0.34], [0.215, 0.46], [0.19, 0.53], [0.11, 0.58], [0.001, 0.6]];
  const torso = mesh(lathe(torsoProfile.map(([r, y]) => [r * bw, y]), 28), sleeveM === shirt ? shirt : shirt, 0, 0, 0, { s: [1, 1, 0.78] });
  chest.add(torso);
  if (o.coat) {
    const len = o.coatLen ?? 0.55; // how far below hips
    const prof = [[0.001, 0.58], [0.13 * bw, 0.57], [0.225 * bw, 0.5], [0.225 * bw + belly * 0.5, 0.3], [0.215 * bw + belly * 0.4, 0.05], [0.24 * bw, -len * 0.5], [0.28 * bw, -len]];
    const coat = mesh(lathe(prof, 28), coatM, 0, 0, 0, { s: [1, 1, 0.8] });
    coat.material = coatM; coat.geometry.computeVertexNormals();
    // open coat: render both sides so inner hem looks solid
    chest.add(coat);
  }
  if (o.robe) {
    const prof = [[0.001, 0.58], [0.15 * bw, 0.57], [0.26 * bw, 0.48], [0.27 * bw + belly, 0.2], [0.3 * bw + belly * 0.8, -0.2], [0.36 * bw, -0.6], [0.42 * bw, -0.9]];
    chest.add(mesh(lathe(prof, 32), M(o.robe, { rough: 0.7, tex: ['fabric', 6, 6], normalScale: 0.8 }), 0, 0, 0, { s: [1, 1, 0.85] }));
    if (o.fur) {
      chest.add(mesh(G('torus', 0.25 * bw, 0.07, 10, 28), M(0xf3ede3, { rough: 1 }), 0, 0.52, 0, { rx: Math.PI / 2, s: [1, 0.85, 1] }));
      chest.add(mesh(G('torus', 0.42 * bw, 0.05, 8, 32), M(0xf3ede3, { rough: 1 }), 0, -0.88, 0, { rx: Math.PI / 2, s: [1, 0.85, 1] }));
    }
  }
  if (o.apron) chest.add(mesh(G('box', 0.34, 0.75, 0.02), M(o.apron, { rough: 0.95, tex: ['fabric', 2, 2] }), 0, -0.05, 0.175 + belly * 0.8));
  if (o.belt !== false && !o.robe) chest.add(mesh(G('torus', 0.2, 0.025, 8, 28), M(o.beltColor ?? 0x2a1a10, { rough: 0.4 }), 0, 0.0, 0, { rx: Math.PI / 2, s: [bw, 0.78, 1] }));
  if (o.ruff) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      chest.add(mesh(G('sphere', 0.05, 10, 8), M(0xfaf6ee, { rough: 0.9 }), Math.cos(a) * 0.11, 0.6, Math.sin(a) * 0.1, { s: [1, 0.6, 1] }));
    }
  }
  if (o.chain) chest.add(mesh(G('torus', 0.16, 0.014, 6, 30), M(0xe8b84a, { rough: 0.25, metal: 1 }), 0, 0.48, 0.07, { rx: 1.2 }));
  if (o.buttons) for (let i = 0; i < 4; i++) chest.add(mesh(G('sphere', 0.015, 8, 6), M(0xd8b060, { rough: 0.3, metal: 1 }), 0, 0.1 + i * 0.11, 0.16 + (i === 0 ? belly * 0.7 : 0), { cast: false }));
  if (o.scarf) chest.add(mesh(G('torus', 0.1, 0.04, 8, 20), M(o.scarf, { rough: 1 }), 0, 0.57, 0.01, { rx: Math.PI / 2 }));
  if (o.shawl) chest.add(mesh(lathe([[0.001, 0.62], [0.14, 0.6], [0.25, 0.48], [0.27, 0.3], [0.22, 0.25]], 24), M(o.shawl, { rough: 1, tex: ['fabric', 3, 3], side: THREE.DoubleSide }), 0, 0, 0, { s: [bw, 1, 0.82] }));

  // Neck + head
  chest.add(mesh(G('cyl', 0.06, 0.07, 0.12, 12), skin, 0, 0.63, 0));
  const head = new THREE.Group(); head.position.y = 0.69; chest.add(head);
  const hs = 0.19;
  head.add(mesh(G('sphere', hs, 32, 24), skin, 0, 0.13, 0, { s: [0.98, 1.06, 1] }));
  head.add(mesh(G('sphere', 0.044, 16, 12), cheek, 0, 0.115, 0.18, { s: [o.noseW ?? 0.95, 1, 1.25] }));
  for (const sx of [-1, 1]) {
    head.add(mesh(G('sphere', 0.045, 12, 10), skin, sx * 0.18, 0.12, -0.005, { s: [0.45, 1, 0.8] }));
    head.add(mesh(G('sphere', 0.04, 12, 10), cheek, sx * 0.095, 0.08, 0.128, { s: [1, 0.7, 0.5], cast: false }));
  }
  // Eyes with lids
  const eyes = [], lids = [], brows = [], pupils = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(sx * 0.07, 0.17, 0.138); head.add(eye);
    eye.add(mesh(G('sphere', 0.043, 16, 12), white, 0, 0, 0, { cast: false }));
    const pup = mesh(G('sphere', 0.025, 12, 10), pupilM, 0, 0, 0.029, { cast: false }); eye.add(pup); pupils.push(pup);
    pup.add(mesh(G('sphere', 0.006, 6, 6), M(0xffffff, { emissive: 0xffffff, ei: 0.6 }), 0.007, 0.008, 0.017, { cast: false }));
    const lid = new THREE.Group(); eye.add(lid);
    lid.add(mesh(new THREE.SphereGeometry(0.048, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), skin, 0, 0, 0, { cast: false }));
    lids.push(lid); eyes.push(eye);
    const brow = mesh(G('cap', 0.013, 0.06, 4, 8), hairM, sx * 0.072, 0.232, 0.165, { rz: Math.PI / 2, cast: false });
    head.add(brow); brows.push(brow);
  }
  // Mouth
  const mouth = new THREE.Group(); mouth.position.set(0, 0.04, 0.172); head.add(mouth);
  const smile = mesh(G('torus', 0.04, 0.009, 6, 16, Math.PI), M(0x5a1e1a, { rough: 0.5 }), 0, 0.01, 0, { rz: Math.PI, cast: false });
  mouth.add(smile);
  const mouthO = mesh(G('sphere', 0.026, 12, 10), M(0x3a0e0c, { rough: 0.6 }), 0, 0, -0.006, { s: [0.85, 1.1, 0.22], cast: false });
  mouthO.visible = false; mouth.add(mouthO);

  // Hair / beard
  if (o.hairStyle !== 'bald' && !['coif', 'bonnet', 'beanie', 'chef', 'nightcap'].includes(o.hat)) head.add(mesh(new THREE.SphereGeometry(hs * 1.05, 28, 16, 0, Math.PI * 2, 0, o.hairStyle === 'long' ? 2.1 : 1.5), hairM, 0, 0.135, -0.018, { rx: -0.42, s: [1.0, 1.07, 1.0] }));
  if (o.hairStyle === 'bun') head.add(mesh(G('sphere', 0.08, 12, 10), hairM, 0, 0.27, -0.14));
  if (o.beard) {
    if (o.beard === 'full') head.add(mesh(G('sphere', 0.15, 20, 14), hairM, 0, 0.0, 0.07, { s: [1.15, 1.0, 0.85] }));
    if (o.beard === 'pointed') head.add(mesh(G('cone', 0.1, 0.2, 14), hairM, 0, -0.04, 0.12, { rx: Math.PI + 0.35 }));
    // stubble: mustache line only (a patch read as dirt on screen)
    head.add(mesh(G('cap', 0.018, 0.08, 4, 8), hairM, 0, 0.075, 0.18, { rz: Math.PI / 2, cast: false }));
    mouth.position.z = 0.19;
  }
  if (o.mustache) head.add(mesh(G('cap', 0.02, 0.09, 4, 8), hairM, 0, 0.075, 0.185, { rz: Math.PI / 2, cast: false }));

  // Hats
  const hatM = M(o.hatColor ?? 0x2b2320, { rough: 0.85, tex: ['fabric', 2, 2] });
  const hat = new THREE.Group(); head.add(hat);
  switch (o.hat) {
    case 'cap':
      hat.add(mesh(G('sphere', 0.205, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hatM, 0, 0.255, -0.01, { s: [1.08, 0.5, 1.1] }));
      hat.add(mesh(G('cyl', 0.2, 0.21, 0.07, 24), hatM, 0, 0.24, -0.01, { s: [1.04, 1, 1.06] }));
      hat.add(mesh(G('cyl', 0.13, 0.13, 0.015, 20), hatM, 0, 0.225, 0.15, { s: [1.1, 1, 0.8], rx: 0.2 }));
      break;
    case 'top':
      hat.add(mesh(G('cyl', 0.135, 0.125, 0.27, 24), hatM, 0, 0.42, -0.01));
      hat.add(mesh(G('cyl', 0.22, 0.22, 0.015, 28), hatM, 0, 0.29, -0.01, { s: [1, 1, 0.85] }));
      hat.add(mesh(G('cyl', 0.137, 0.137, 0.04, 24), M(0x111111, { rough: 0.4 }), 0, 0.32, -0.01));
      break;
    case 'coif':
      hat.add(mesh(G('sphere', 0.232, 24, 14, 0, Math.PI * 2, 0, 1.85), hatM, 0, 0.135, -0.03, { rx: -0.62 }));
      chest.add(mesh(lathe([[0.001, 0.68], [0.12, 0.66], [0.27, 0.53], [0.3, 0.42], [0.001, 0.42]], 20), hatM, 0, 0, 0, { s: [1, 1, 0.85] }));
      break;
    case 'bonnet':
      hat.add(mesh(G('sphere', 0.225, 24, 14, 0, Math.PI * 2, 0, 1.75), hatM, 0, 0.13, -0.035, { rx: -0.75 }));
      hat.add(mesh(G('torus', 0.2, 0.02, 6, 24), M(o.ribbon ?? 0x7a2a3a, { rough: 0.6 }), 0, 0.12, 0.04, { rx: 0.9 }));
      break;
    case 'crown': {
      const gold = M(0xf0c040, { rough: 0.22, metal: 1 });
      hat.add(mesh(G('cyl', 0.16, 0.15, 0.1, 24, 1, true), gold, 0, 0.32, 0));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        hat.add(mesh(G('cone', 0.03, 0.09, 8), gold, Math.cos(a) * 0.155, 0.41, Math.sin(a) * 0.155));
        hat.add(mesh(G('sphere', 0.018, 8, 6), M(i % 2 ? 0xc0182a : 0x2050c0, { rough: 0.1, metal: 0.3, emissive: i % 2 ? 0x400008 : 0x081840, ei: 1 }), Math.cos(a + 0.4) * 0.16, 0.32, Math.sin(a + 0.4) * 0.16, { cast: false }));
      }
      hat.add(mesh(G('sphere', 0.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x8a1020, { rough: 0.8 }), 0, 0.33, 0, { s: [1, 0.6, 1] }));
      break;
    }
    case 'tudor':
      hat.add(mesh(G('cyl', 0.24, 0.24, 0.04, 28), hatM, 0.0, 0.31, 0, { rz: 0.15, rx: -0.1 }));
      hat.add(mesh(G('sphere', 0.16, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hatM, 0, 0.3, 0, { s: [1, 0.5, 1] }));
      hat.add(mesh(G('sphere', 0.05, 12, 8), M(0xfaf8f0, { rough: 0.9 }), 0.16, 0.36, -0.04, { s: [0.5, 0.5, 3.0], ry: 0.6, rx: -0.5 }));
      hat.add(mesh(G('sphere', 0.02, 8, 6), M(0xf0c040, { metal: 1, rough: 0.2 }), 0.12, 0.33, 0.1));
      break;
    case 'chef':
      hat.add(mesh(G('cyl', 0.17, 0.15, 0.12, 20), M(0xfbfbf8, { rough: 0.95 }), 0, 0.33, 0));
      hat.add(mesh(G('sphere', 0.19, 20, 12), M(0xfbfbf8, { rough: 0.95 }), 0, 0.45, 0, { s: [1, 0.6, 1] }));
      break;
    case 'beanie':
      hat.add(mesh(G('sphere', 0.205, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), hatM, 0, 0.17, -0.01, { s: [1, 0.9, 1] }));
      break;
    case 'nightcap':
      hat.add(mesh(G('cone', 0.2, 0.45, 16), M(0xe8e2d0, { rough: 1, tex: ['fabric', 2, 2] }), 0.05, 0.38, -0.08, { rz: -0.6, rx: -0.3 }));
      hat.add(mesh(G('sphere', 0.045, 10, 8), M(0xe8e2d0), 0.24, 0.5, -0.15));
      break;
  }

  // Arms
  const arm = (sx) => {
    const sh = new THREE.Group(); sh.position.set(sx * 0.235 * bw, 0.49, 0); chest.add(sh);
    sh.add(mesh(G('sphere', 0.07, 14, 10), sleeveM, 0, 0, 0));
    sh.add(mesh(G('cap', 0.062, 0.22, 6, 12), sleeveM, 0, -0.15, 0));
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
    el.add(mesh(G('cap', 0.054, 0.2, 6, 12), sleeveM, 0, -0.13, 0));
    el.add(mesh(G('cyl', 0.06, 0.065, 0.05, 12), M(o.cuff ?? 0xe8e0d0, { rough: 0.9 }), 0, -0.25, 0));
    const hand = new THREE.Group(); hand.position.y = -0.3; el.add(hand);
    hand.add(mesh(G('sphere', 0.055, 14, 10), o.gloves ? M(o.gloves, { rough: 0.7 }) : skin, 0, -0.01, 0, { s: [0.85, 1.1, 0.7] }));
    hand.add(mesh(G('cap', 0.018, 0.04, 4, 8), o.gloves ? M(o.gloves) : skin, sx * -0.04, 0.0, 0.03, { rz: sx * 0.6 }));
    return { sh, el, hand };
  };
  const armL = arm(1), armR = arm(-1);
  // Legs
  const leg = (sx) => {
    const hip = new THREE.Group(); hip.position.set(sx * 0.1 * bw, -0.02, 0); hips.add(hip);
    hip.add(mesh(G('cap', 0.078, 0.3, 6, 12), pants, 0, -0.2, 0));
    const knee = new THREE.Group(); knee.position.y = -0.42; hip.add(knee);
    knee.add(mesh(G('cap', 0.064, 0.28, 6, 12), M(o.hose ?? o.pants ?? 0x4a3a2c, { rough: 0.9, tex: ['fabric', 3, 3], normalScale: 0.5 }), 0, -0.19, 0));
    const foot = new THREE.Group(); foot.position.y = -0.42; knee.add(foot);
    foot.add(mesh(G('cap', 0.068, 0.12, 6, 12), bootM, 0, 0.02, 0.05, { rx: Math.PI / 2 }));
    foot.add(mesh(G('cyl', 0.075, 0.072, 0.12, 12), bootM, 0, 0.07, 0));
    return { hip, knee, foot };
  };
  const legL = leg(1), legR = leg(-1);
  if (o.robe) { legL.hip.visible = false; legR.hip.visible = false; }

  const rig = { root, body, hips, chest, head, hat, armL, armR, legL, legR, lids, brows, pupils, eyes, smile, mouthO, mouth, H };
  rig.baseHipY = 0.9;
  setFace(rig, { lid: 0, brow: 0, mouth: 'smile' });
  return rig;
}

// Face: lid 0 open .. 1 closed; brow -1 sad .. +1 angry; mouth: 'smile'|'frown'|'flat'|'o'|'grin'
export function setFace(rig, { lid = 0, brow = 0, mouth = 'smile', look = [0, 0], browY = 0 } = {}) {
  for (const l of rig.lids) { l.rotation.x = lerp(-0.2, 1.45, clamp(lid)); l.visible = lid > 0.04; }
  rig.brows.forEach((b, i) => { const s = i === 0 ? 1 : -1; b.rotation.z = Math.PI / 2 + s * brow * 0.35; b.position.y = 0.232 + browY * 0.03 - Math.abs(brow) * 0.006; });
  for (const p of rig.pupils) { p.position.x = look[0] * 0.012; p.position.y = look[1] * 0.012; }
  rig.mouthO.visible = mouth === 'o';
  rig.smile.visible = mouth !== 'o';
  rig.smile.rotation.z = mouth === 'frown' ? 0 : Math.PI;
  rig.smile.scale.set(mouth === 'grin' ? 1.4 : mouth === 'flat' ? 1 : 1, mouth === 'flat' ? 0.15 : mouth === 'grin' ? 1.3 : 1, 1);
  rig.smile.position.y = mouth === 'frown' ? -0.02 : 0.01;
}

// Reset all joints.
export function rest(rig) {
  for (const a of [rig.armL, rig.armR]) { a.sh.rotation.set(0, 0, 0); a.el.rotation.set(0, 0, 0); a.hand.rotation.set(0, 0, 0); }
  for (const l of [rig.legL, rig.legR]) { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); l.foot.rotation.set(0, 0, 0); }
  rig.armL.sh.rotation.z = 0.12; rig.armR.sh.rotation.z = -0.12;
  rig.chest.rotation.set(0, 0, 0); rig.head.rotation.set(0, 0, 0); rig.hips.position.y = rig.baseHipY; rig.hips.rotation.set(0, 0, 0);
}

// Breathing idle on top of the current pose.
export function idle(rig, t, amt = 1) {
  const b = Math.sin(t * 1.7) * 0.012 * amt;
  rig.chest.scale.set(1 + b, 1 + b * 0.5, 1 + b);
  rig.head.rotation.x += Math.sin(t * 0.9) * 0.02 * amt;
  rig.head.rotation.y += Math.sin(t * 0.43) * 0.04 * amt;
}

// Walk cycle; phase in radians. amt 0..1 blends stride size.
export function walk(rig, phase, amt = 1, { armSwing = 1, heavy = 0 } = {}) {
  const s = Math.sin(phase), c = Math.cos(phase);
  rig.legL.hip.rotation.x = -s * 0.5 * amt;
  rig.legR.hip.rotation.x = s * 0.5 * amt;
  rig.legL.knee.rotation.x = Math.max(0, c) * 0.8 * amt + 0.05;
  rig.legR.knee.rotation.x = Math.max(0, -c) * 0.8 * amt + 0.05;
  rig.legL.foot.rotation.x = -Math.max(0, c) * 0.3 * amt;
  rig.legR.foot.rotation.x = -Math.max(0, -c) * 0.3 * amt;
  rig.armL.sh.rotation.x = s * 0.45 * amt * armSwing;
  rig.armR.sh.rotation.x = -s * 0.45 * amt * armSwing;
  rig.armL.el.rotation.x = -0.25 * amt * armSwing; rig.armR.el.rotation.x = -0.25 * amt * armSwing;
  rig.hips.position.y = rig.baseHipY - (1 - Math.abs(c)) * 0.0 + Math.abs(s) * 0.025 * amt - heavy * 0.03;
  rig.hips.rotation.y = s * 0.08 * amt;
  rig.chest.rotation.y = -s * 0.12 * amt;
  rig.chest.rotation.x = 0.04 * amt + heavy * 0.2;
  rig.chest.rotation.z = c * 0.02 * amt;
}

// Point the head toward a world position (limited).
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
export function lookAtWorld(rig, target, amt = 1) {
  rig.head.updateWorldMatrix(true, false);
  const hp = new THREE.Vector3().setFromMatrixPosition(rig.head.matrixWorld);
  const parentQ = new THREE.Quaternion(); rig.head.parent.getWorldQuaternion(parentQ);
  _v.copy(target).sub(hp).normalize().applyQuaternion(parentQ.clone().invert());
  const yaw = clamp(Math.atan2(_v.x, _v.z), -1.1, 1.1), pitch = clamp(-Math.asin(clamp(_v.y, -1, 1)), -0.6, 0.6);
  rig.head.rotation.y = lerp(rig.head.rotation.y, yaw, amt);
  rig.head.rotation.x = lerp(rig.head.rotation.x, pitch, amt);
}

// ---------- Dog (long-bodied turnspit / street dog) ----------
export function makeDog(o = {}) {
  const fur = M(o.fur ?? 0xa86a3a, { rough: 0.95, tex: ['fabric', 2, 2], normalScale: 1.5 });
  const fur2 = M(o.fur2 ?? 0xf2e2c8, { rough: 0.95 });
  const dark = M(0x1a1110, { rough: 0.3 });
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 0.3; root.add(body);
  body.add(mesh(G('cap', 0.13, 0.45, 8, 16), fur, 0, 0, 0, { rz: Math.PI / 2, ry: Math.PI / 2 }));
  body.add(mesh(G('cap', 0.1, 0.3, 8, 12), fur2, 0, -0.05, 0.02, { rx: Math.PI / 2, s: [0.9, 1, 0.7] }));
  const neck = new THREE.Group(); neck.position.set(0, 0.06, 0.3); body.add(neck);
  const head = new THREE.Group(); head.position.set(0, 0.12, 0.08); neck.add(head);
  neck.add(mesh(G('cap', 0.09, 0.12, 6, 10), fur, 0, 0.05, 0.03, { rx: -0.7 }));
  head.add(mesh(G('sphere', 0.13, 20, 16), fur, 0, 0, 0, { s: [1, 0.95, 1.05] }));
  head.add(mesh(G('cap', 0.07, 0.1, 6, 12), fur2, 0, -0.04, 0.12, { rx: Math.PI / 2 }));
  head.add(mesh(G('sphere', 0.035, 12, 10), dark, 0, -0.01, 0.235, { s: [1.2, 0.9, 1] }));
  const tongue = mesh(G('sphere', 0.03, 10, 8), M(0xd85a6a, { rough: 0.4 }), 0, -0.1, 0.17, { s: [0.9, 0.4, 1.4] }); head.add(tongue);
  const eyesD = [];
  for (const sx of [-1, 1]) {
    const e = mesh(G('sphere', 0.03, 12, 10), M(0xffffff, { rough: 0.2 }), sx * 0.06, 0.04, 0.1); head.add(e);
    e.add(mesh(G('sphere', 0.02, 10, 8), dark, 0, 0, 0.016));
    eyesD.push(e);
    const ear = new THREE.Group(); ear.position.set(sx * 0.1, 0.07, -0.01); head.add(ear);
    ear.add(mesh(G('sphere', 0.07, 12, 10), M(o.ear ?? 0x6a3e20, { rough: 0.95 }), sx * 0.02, -0.07, 0, { s: [0.35, 1, 0.7] }));
    ear.rotation.z = sx * 0.3;
    head.userData['ear' + sx] = ear;
  }
  const legs = [];
  for (const [x, z] of [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.2], [0.09, -0.2]]) {
    const l = new THREE.Group(); l.position.set(x, -0.05, z); body.add(l);
    l.add(mesh(G('cap', 0.045, 0.14, 6, 10), fur, 0, -0.1, 0));
    l.add(mesh(G('sphere', 0.05, 10, 8), fur2, 0, -0.2, 0.02, { s: [1, 0.6, 1.3] }));
    legs.push(l);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.06, -0.33); body.add(tail);
  tail.add(mesh(G('cap', 0.03, 0.2, 6, 8), fur, 0, 0.1, -0.03, { rx: -0.6 }));
  return { root, body, head, neck, legs, tail, tongue, eyes: eyesD };
}
export function dogRun(d, phase, amt = 1) {
  const s = Math.sin(phase);
  d.legs[0].rotation.x = s * 0.9 * amt; d.legs[1].rotation.x = Math.sin(phase + 0.6) * 0.9 * amt;
  d.legs[2].rotation.x = -Math.sin(phase + 0.3) * 0.9 * amt; d.legs[3].rotation.x = -Math.sin(phase + 0.9) * 0.9 * amt;
  d.body.position.y = 0.3 + Math.abs(Math.cos(phase)) * 0.04 * amt;
  d.body.rotation.x = Math.sin(phase) * 0.06 * amt;
  d.tail.rotation.y = Math.sin(phase * 2) * 0.5;
  d.head.userData.ear1.rotation.x = Math.sin(phase + 1) * 0.3 * amt;
  d.head.userData['ear-1'].rotation.x = Math.sin(phase + 1.2) * 0.3 * amt;
}

// ---------- Small animals ----------
export function makeLeech() {
  const g = new THREE.Group();
  const segs = [];
  const m = M(0x2e2a1c, { rough: 0.25, metal: 0.1 });
  const m2 = M(0x3a3622, { rough: 0.3 });
  for (let i = 0; i < 9; i++) {
    const r = 0.035 * Math.sin(((i + 1) / 10) * Math.PI) + 0.01;
    const s = mesh(G('sphere', 1, 12, 10), i % 3 === 1 ? m2 : m, 0, 0, i * 0.035, { s: [r * 1.4, r * 0.8, r * 1.6] });
    g.add(s); segs.push(s);
  }
  g.userData.segs = segs;
  return g;
}
export function leechWiggle(l, t, amp = 1) {
  l.userData.segs.forEach((s, i) => { s.position.x = Math.sin(t * 5 - i * 0.7) * 0.02 * amp; s.position.y = Math.sin(t * 5 - i * 0.7 + 1) * 0.01 * amp; });
}

export function makeBird(color = 0x2a2a30) {
  const g = new THREE.Group();
  const m = M(color, { rough: 0.8 });
  g.add(mesh(G('sphere', 0.08, 10, 8), m, 0, 0, 0, { s: [0.8, 0.8, 1.6], cast: false }));
  const wl = new THREE.Group(), wr = new THREE.Group();
  wl.add(mesh(G('box', 0.3, 0.01, 0.1), m, 0.15, 0, 0, { cast: false })); wr.add(mesh(G('box', 0.3, 0.01, 0.1), m, -0.15, 0, 0, { cast: false }));
  g.add(wl, wr); g.userData = { wl, wr };
  return g;
}
export function flap(b, t) { const a = Math.sin(t * 12) * 0.7; b.userData.wl.rotation.z = a; b.userData.wr.rotation.z = -a; }

export function makeSheep() {
  const g = new THREE.Group();
  const wool = M(0xf4f0e6, { rough: 1 });
  const face = M(0x2a2420, { rough: 0.8 });
  for (let i = 0; i < 9; i++) g.add(mesh(G('sphere', 0.18, 12, 10), wool, (i % 3 - 1) * 0.15, 0.45 + (i % 2) * 0.06, (Math.floor(i / 3) - 1) * 0.18));
  g.add(mesh(G('sphere', 0.11, 12, 10), face, 0, 0.5, 0.36, { s: [0.85, 1, 1.2] }));
  for (const [x, z] of [[-0.1, 0.15], [0.1, 0.15], [-0.1, -0.15], [0.1, -0.15]]) g.add(mesh(G('cyl', 0.03, 0.03, 0.3, 6), face, x, 0.15, z));
  return g;
}
export function makeFly() {
  const g = new THREE.Group();
  g.add(mesh(G('sphere', 0.012, 8, 6), M(0x101010, { rough: 0.3 }), 0, 0, 0, { cast: false }));
  g.add(mesh(G('sphere', 0.012, 6, 4), M(0xcfe0ff, { transparent: true, opacity: 0.5 }), 0.01, 0.008, 0, { s: [1, 0.2, 0.6], cast: false }));
  g.add(mesh(G('sphere', 0.012, 6, 4), M(0xcfe0ff, { transparent: true, opacity: 0.5 }), -0.01, 0.008, 0, { s: [1, 0.2, 0.6], cast: false }));
  return g;
}
export function makeHorse(color = 0x6b4226) {
  const g = new THREE.Group();
  const m = M(color, { rough: 0.6 }), mane = M(0x231812, { rough: 0.9 });
  g.add(mesh(G('cap', 0.28, 0.8, 8, 16), m, 0, 1.15, 0, { rx: Math.PI / 2 }));
  const neck = mesh(G('cap', 0.15, 0.45, 8, 12), m, 0, 1.55, 0.55, { rx: 0.6 }); g.add(neck);
  g.add(mesh(G('cap', 0.12, 0.35, 8, 12), m, 0, 1.8, 0.85, { rx: 1.9 }));
  g.add(mesh(G('box', 0.05, 0.5, 0.35), mane, 0, 1.68, 0.5, { rx: 0.6 }));
  for (const sx of [-1, 1]) g.add(mesh(G('sphere', 0.025, 8, 6), M(0x111111, { rough: 0.2 }), sx * 0.1, 1.88, 0.85));
  const legs = [];
  for (const [x, z] of [[-0.15, 0.45], [0.15, 0.45], [-0.15, -0.45], [0.15, -0.45]]) {
    const l = new THREE.Group(); l.position.set(x, 1.0, z); g.add(l);
    l.add(mesh(G('cap', 0.07, 0.75, 6, 10), m, 0, -0.45, 0));
    l.add(mesh(G('cyl', 0.08, 0.09, 0.1, 10), mane, 0, -0.95, 0));
    legs.push(l);
  }
  g.add(mesh(G('cap', 0.04, 0.5, 4, 8), mane, 0, 1.2, -0.75, { rx: 0.5 }));
  g.userData.legs = legs;
  return g;
}
export function horseWalk(h, phase) { h.userData.legs.forEach((l, i) => { l.rotation.x = Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.3; }); }

export { glowMat };
