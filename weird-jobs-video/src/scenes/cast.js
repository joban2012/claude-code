// The recurring characters, each with period outfits and their signature props.
import * as THREE from 'three';
import { makeCharacter, rest, makeDog, setGrip, reachArm } from '../characters.js';
import { M, G, mesh } from '../mat.js';
import * as P from '../props.js';

function strawHat(rig) {
  const straw = M(0xc8a860, { rough: 0.95, tex: ['thatch', 2, 2] });
  rig.hat.add(mesh(G('cyl', 0.34, 0.36, 0.02, 28), straw, 0, 0.24, 0));
  rig.hat.add(mesh(G('cyl', 0.15, 0.18, 0.14, 20), straw, 0, 0.31, 0));
  rig.hat.add(mesh(G('cyl', 0.182, 0.182, 0.035, 20), M(0x6a3a2a), 0, 0.27, 0));
}

// A pole held at its bottom end. Place it with set(bottomWorld, tipWorld); tip ornament sits at the far end.
export function makePole({ len = 4.2, thick = 0.02, color = 0x7a5a3a, tip = 'none' } = {}) {
  const g = new THREE.Group();
  const shaft = new THREE.Group(); g.add(shaft);
  const geo = new THREE.CylinderGeometry(thick * 0.85, thick, 1, 8); geo.translate(0, 0.5, 0);
  const sm = new THREE.Mesh(geo, M(color, { rough: 0.6, tex: ['planks', 0.2, 2] })); sm.castShadow = true; shaft.add(sm);
  const tipG = new THREE.Group(); g.add(tipG);
  let flameM = null;
  if (tip === 'knocker') {
    tipG.add(mesh(G('sphere', 0.035, 10, 8), M(0x4a3a2a), 0, 0, 0));
    for (let i = 0; i < 7; i++) tipG.add(mesh(G('cyl', 0.003, 0.003, 0.12, 4), M(0x8a8478, { metal: 0.7, rough: 0.4 }), Math.cos(i) * 0.025, 0.05, Math.sin(i) * 0.025, { rz: Math.cos(i) * 0.5, rx: Math.sin(i) * 0.5, cast: false }));
  }
  if (tip === 'lamp') {
    tipG.add(mesh(G('cyl', 0.028, 0.022, 0.12, 8), M(0xb89040, { metal: 1, rough: 0.35 }), 0, 0, 0));
    tipG.add(mesh(G('torus', 0.03, 0.006, 6, 12, Math.PI), M(0x6a6a6a, { metal: 1 }), 0.03, 0.08, 0, { rz: -0.4 })); // turn-key hook
    flameM = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffb040, emissiveIntensity: 1.6 });
    tipG.add(mesh(G('sphere', 0.022, 10, 8), flameM, 0, 0.08, 0, { s: [0.8, 1.7, 0.8], cast: false }));
  }
  const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  g.userData = {
    len, flameM, tip: tipG,
    set(bottom, tipPos) {
      d.copy(tipPos).sub(bottom); const L = d.length(); d.normalize();
      g.position.copy(bottom); g.quaternion.setFromUnitVectors(up, d);
      shaft.scale.set(1, L, 1); tipG.position.set(0, L, 0);
      g.updateMatrixWorld(true);
    },
    // world point a given distance up the pole from the bottom
    at(dist) { return new THREE.Vector3(0, dist, 0).applyQuaternion(g.quaternion).add(g.position); },
  };
  return g;
}
// Both hands on the pole: right at the bottom end, left `gap` further up.
export function holdPole(rig, pole, gap = 0.5) {
  reachArm(rig, 'R', pole.userData.at(0.06), [-0.7, -1, -0.2]);
  reachArm(rig, 'L', pole.userData.at(0.06 + gap), [0.7, -1, -0.2]);
  setGrip(rig, 'L', 0.95); setGrip(rig, 'R', 0.95);
}

export function everyman() {
  const c = makeCharacter({ skin: 'fair', shirt: 0xd8ccb0, vest: 0x5a6a3a, pants: 0x5a4a3a, hose: 0x4a3a2a, hair: 0x6a4020, hat: 'cap', hatColor: 0x5a3a2a, beard: 'stubble', boots: 0x4a2e1a });
  rest(c); return c;
}

export function gongFarmer() {
  const c = makeCharacter({ skin: 'rosy', shirt: 0x8a7a5a, vest: 0x5a4632, pants: 0x4a3a2a, hose: 0x3a2e22, hair: 0x4a3020, hat: 'coif', hatColor: 0x5a4632, beard: 'stubble', apron: 0x6a5438, boots: 0x2a1e14, tallBoots: true, build: 1.08, belly: 0.03, gloves: 0x3a2a1c });
  const lan = P.lantern(1.6); c.armL.hand.add(lan); lan.position.set(0, -0.36, 0.02);
  const sh = P.shovel(); c.armR.hand.add(sh); sh.position.set(0, -0.05, 0.02);
  c.chest.add(mesh(G('sphere', 0.06, 8, 6), M(0x3a2a14, { rough: 1 }), 0.08, -0.15, 0.19, { s: [1, 0.6, 0.2], cast: false }));
  c.chest.add(mesh(G('sphere', 0.05, 8, 6), M(0x3a2a14, { rough: 1 }), -0.1, 0.05, 0.18, { s: [1, 0.7, 0.2], cast: false }));
  c.props = { lantern: lan, shovel: sh };
  rest(c); setGrip(c, 'L', 0.9); setGrip(c, 'R', 0.9); return c;
}

export function knockerUp() {
  const c = makeCharacter({ skin: 'fair', shirt: 0xd0c8b8, vest: 0x5a4a3a, coat: 0x2a2e38, coatLen: 0.62, pants: 0x2a2a2a, hair: 0x6a6a6a, hat: 'top', hatColor: 0x1a1a1e, mustache: true, scarf: 0x7a2a2a, boots: 0x161210, buttons: true, height: 1.04, build: 0.95 });
  const pole = makePole({ len: 4.2, tip: 'knocker', thick: 0.032 });
  const shooter = mesh(G('cyl', 0.012, 0.014, 0.35, 8), M(0x6a5a3a, { rough: 0.5 }), 0, -0.05, 0.12, { rx: Math.PI / 2 });
  shooter.visible = false; c.armL.hand.add(shooter);
  c.props = { pole, shooter };
  rest(c); return c;
}

export function sleeper() {
  const c = makeCharacter({ skin: 'rosy', shirt: 0xd8d0be, pants: 0xd8d0be, hair: 0x8a5a2a, hat: 'nightcap', beard: 'stubble', build: 1.05, belly: 0.03, belt: false, boots: 0xc8a888 });
  rest(c); return c;
}

export function leechCollector() {
  const c = makeCharacter({ skin: 'tan', shirt: 0xc8bca0, vest: 0x6a5a3a, pants: 0x5a6a7a, hose: 0xc98f66, hair: 0x5a3a20, beard: 'full', boots: 0xa87a56, build: 1.0, cuff: 0xc8bca0 });
  strawHat(c);
  const j = P.jar(null, 1.2); c.armL.hand.add(j); j.position.set(0, -0.12, 0.06);
  const net = new THREE.Group();
  net.add(mesh(G('cyl', 0.015, 0.015, 1.8, 6), M(0x8a6a44), 0, 0.6, 0));
  net.add(mesh(G('torus', 0.2, 0.012, 6, 20), M(0x6a5a3a), 0, -0.45, 0.0, { rx: Math.PI / 2 }));
  net.add(mesh(G('sphere', 0.2, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xc8c0a0, { transparent: true, opacity: 0.5, side: THREE.DoubleSide }), 0, -0.45, 0, { cast: false }));
  c.armR.hand.add(net);
  c.props = { jar: j, net };
  rest(c); setGrip(c, 'L', 0.85); setGrip(c, 'R', 0.95); return c;
}

export function doctor() {
  const c = makeCharacter({ skin: 'pale', shirt: 0xd8d2c4, vest: 0x3a2a2a, coat: 0x1a1a22, coatLen: 0.6, pants: 0x1a1a1a, hair: 0xd0d0d0, hairStyle: 'long', boots: 0x111111, buttons: true, height: 1.02, shoeBuckle: true });
  for (const sx of [-1, 1]) c.head.add(mesh(G('torus', 0.04, 0.005, 6, 16), M(0xc8a040, { metal: 1, rough: 0.3 }), sx * 0.068, 0.165, 0.19, { cast: false }));
  c.head.add(mesh(G('box', 0.05, 0.006, 0.006), M(0xc8a040, { metal: 1 }), 0, 0.17, 0.195, { cast: false }));
  rest(c); return c;
}

export function king() {
  const c = makeCharacter({ skin: 'rosy', shirt: 0x8a1424, robe: 0xa01828, fur: true, hose: 0xd8c8a0, hair: 0xb06a30, beard: 'full', hat: 'crown', build: 1.25, belly: 0.1, height: 1.06, boots: 0x2a1410, shoeBuckle: true, sash: 0xc8a040 });
  c.chest.add(mesh(G('torus', 0.18, 0.02, 6, 30), M(0xd8b04a, { rough: 0.3, metal: 1 }), 0, 0.45, 0.08, { rx: 1.2 }));
  rest(c); return c;
}

export function groom() {
  const c = makeCharacter({ skin: 'fair', shirt: 0x2a5a3a, coat: 0x1e4a2e, coatLen: 0.3, coatOpen: 0.18, pants: 0x1a2a1e, hose: 0xd0c8b0, hair: 0x2a1a10, beard: 'pointed', hat: 'tudor', hatColor: 0x161616, ruff: true, chain: true, buttons: true, boots: 0x1a1210, shoeBuckle: true, cuff: 0xe0dad0, build: 0.95, height: 1.03 });
  for (const a of [c.armL, c.armR]) for (let i = 0; i < 3; i++) a.sh.add(mesh(G('box', 0.02, 0.12, 0.13), M(0xd0a840, { metal: 1, rough: 0.35 }), 0, -0.08 - i * 0.07, 0.0, { ry: i, cast: false }));
  const towel = mesh(G('box', 0.08, 0.5, 0.25), M(0xd8d2c4, { rough: 1, tex: ['linen', 1, 2] }), 0, -0.15, 0.05);
  towel.visible = false; c.armL.hand.add(towel);
  c.props = { towel };
  rest(c); return c;
}

export function councillor(seed = 0) {
  const cols = [0x1a1a2a, 0x2a1a1a, 0x1a2a2a, 0x2a2a1a];
  const c = makeCharacter({ skin: ['pale', 'rosy', 'fair'][seed % 3], shirt: cols[seed % 4], robe: cols[seed % 4], hose: 0x2a2420, hair: [0x8a8a8a, 0x3a2a1a, 0xc0c0c0][seed % 3], beard: ['full', 'pointed', undefined][seed % 3], hat: 'tudor', hatColor: 0x111111, ruff: seed % 2 === 0, chain: seed % 2 === 1, build: 1.05 + (seed % 2) * 0.1, belly: seed % 2 ? 0.06 : 0, sash: [0x8a1424, 0x2a4a8a, 0x6a5a2a, 0x3a5a3a][seed % 4] });
  rest(c); return c;
}

export function turnspitBoy() {
  const c = makeCharacter({ skin: 'rosy', shirt: 0xc0b090, vest: 0x6a4a2a, pants: 0x5a4a3a, hose: 0x6a5a4a, hair: 0x8a4a1a, hat: 'beanie', hatColor: 0x7a3a2a, apron: 0xc8c0ac, height: 0.8, build: 0.92 });
  rest(c); return c;
}
export function cook(seed = 0) {
  const c = makeCharacter({ skin: ['rosy', 'tan', 'fair'][seed % 3], shirt: 0xd8d2c4, pants: 0x4a3a2a, hair: 0x3a2a1a, hat: 'chef', apron: 0xd0cabe, build: 1.15 + (seed % 2) * 0.1, belly: 0.08, mustache: seed % 2 === 0, beard: seed % 2 ? 'stubble' : undefined });
  rest(c); return c;
}
export function turnspitDog() { return makeDog({ fur: 0xb07a40, fur2: 0xe0d0b4, ear: 0x6a3e20 }); }

export function pureFinder() {
  const c = makeCharacter({ skin: 'fair', shirt: 0x6a5a4a, robe: 0x4a3e34, hose: 0x2a2420, hair: 0x9a9a9a, hairStyle: 'bun', hat: 'bonnet', hatColor: 0x3a3028, ribbon: 0x5a2a2a, shawl: 0x7a5a3a, apron: 0x9a8a6a, build: 0.95, height: 0.96, gloves: 0x2a2018, boots: 0x2a1a10 });
  const b = P.bucket(0x5a3a20); c.armL.hand.add(b); b.position.set(0, -0.36, 0);
  c.props = { bucket: b };
  rest(c); setGrip(c, 'L', 0.95); return c;
}
export function tanner() {
  const c = makeCharacter({ skin: 'tan', shirt: 0xb8a080, pants: 0x3a2a1a, hairStyle: 'bald', hair: 0x2a1a10, mustache: true, apron: 0x6a3e20, build: 1.2, belly: 0.06, gloves: 0x4a2a1a, tallBoots: true });
  rest(c); return c;
}

export function lamplighter() {
  const c = makeCharacter({ skin: 'fair', shirt: 0xd0c8b8, vest: 0x3a2a1a, coat: 0x2a3a5a, coatLen: 0.5, pants: 0x1e2430, hair: 0x5a3a20, hat: 'cap', hatColor: 0x1e2430, mustache: true, buttons: true, boots: 0x161210, build: 1.0, buckle: 0xc0a050 });
  const pole = makePole({ len: 2.6, tip: 'lamp', color: 0x6a4a2a, thick: 0.038 });
  const lad = P.ladder(3.4);
  c.props = { pole, ladder: lad, flame: pole.userData.tip, flameM: pole.userData.flameM };
  rest(c); return c;
}

// A sleeper lying in a bed under a draped blanket. sit(k): 0 lying .. 1 sitting up (blanket follows).
export function bedWithSleeper() {
  const g = new THREE.Group();
  const bd = P.bed({ occupied: true }); g.add(bd);
  const sl = sleeper(); g.add(sl.root);
  // root at the foot end, rotated so the body runs toward the headboard (-z), face up; head on the pillow
  sl.root.position.set(0, 0.86, 0.84); sl.root.rotation.x = -Math.PI / 2;
  const sit = (k) => {
    rest(sl); sl.chest.rotation.x = k * 1.35;
    sl.armL.sh.rotation.z = 0.05 + k * 0.15; sl.armR.sh.rotation.z = -0.05 - k * 0.15;
    if (k < 0.2) { sl.armL.el.rotation.x = -0.05; sl.armR.el.rotation.x = -0.05; } // arms straight along the body, under the blanket
    sl.legL.foot.rotation.x = -0.15; sl.legR.foot.rotation.x = -0.15;
    bd.userData.drape(Math.min(1, Math.max(0, k)));
  };
  sit(0);
  return { group: g, rig: sl, sit };
}
