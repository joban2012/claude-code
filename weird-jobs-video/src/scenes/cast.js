// The recurring characters, each with their signature props.
import * as THREE from 'three';
import { makeCharacter, rest, makeDog } from '../characters.js';
import { M, G, mesh } from '../mat.js';
import * as P from '../props.js';

function strawHat(rig) {
  const straw = M(0xd8b870, { rough: 0.95, tex: ['thatch', 2, 2] });
  rig.hat.add(mesh(G('cyl', 0.34, 0.36, 0.02, 28), straw, 0, 0.24, 0));
  rig.hat.add(mesh(G('cyl', 0.15, 0.18, 0.14, 20), straw, 0, 0.31, 0));
  rig.hat.add(mesh(G('cyl', 0.182, 0.182, 0.035, 20), M(0x6a3a2a), 0, 0.27, 0));
}
function bowler(rig, c = 0x1a1a1a) {
  const m = M(c, { rough: 0.6 });
  rig.hat.add(mesh(G('sphere', 0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.29, -0.01, { s: [1, 0.9, 1.05] }));
  rig.hat.add(mesh(G('cyl', 0.23, 0.23, 0.015, 24), m, 0, 0.29, -0.01, { s: [1, 1, 0.9] }));
}

export function everyman() {
  const c = makeCharacter({ skin: 'fair', shirt: 0x4a6a3a, pants: 0x5a4a3a, hair: 0x6a4020, hat: 'cap', hatColor: 0x5a3a2a, beard: 'stubble', build: 1, apron: undefined });
  rest(c); return c;
}

export function gongFarmer() {
  const c = makeCharacter({ skin: 'rosy', shirt: 0x6a5a40, pants: 0x4a3a2a, hose: 0x3a2e22, hair: 0x4a3020, hat: 'coif', hatColor: 0x5a4632, beard: 'stubble', apron: 0x7a6040, boots: 0x2a1e14, build: 1.08, belly: 0.03, gloves: 0x3a2a1c });
  const lan = P.lantern(5); c.armL.hand.add(lan); lan.position.set(0, -0.32, 0); lan.rotation.x = 0;
  const sh = P.shovel(); c.armR.hand.add(sh); sh.position.set(0, -0.05, 0.02);
  // dirt stains
  c.chest.add(mesh(G('sphere', 0.06, 8, 6), M(0x3a2a14, { rough: 1 }), 0.08, -0.15, 0.19, { s: [1, 0.6, 0.2], cast: false }));
  c.chest.add(mesh(G('sphere', 0.05, 8, 6), M(0x3a2a14, { rough: 1 }), -0.1, 0.05, 0.18, { s: [1, 0.7, 0.2], cast: false }));
  c.props = { lantern: lan, shovel: sh };
  rest(c); return c;
}

export function knockerUp() {
  const c = makeCharacter({ skin: 'fair', shirt: 0xd8d0c0, coat: 0x2a2e38, coatLen: 0.62, pants: 0x2a2a2a, hair: 0x6a6a6a, hat: 'top', hatColor: 0x1a1a1e, mustache: true, scarf: 0x7a2a2a, boots: 0x161210, buttons: true, height: 1.04, build: 0.95 });
  const pole = new THREE.Group();
  pole.add(mesh(G('cyl', 0.018, 0.022, 4.2, 8), M(0x8a6a44, { rough: 0.6 }), 0, 1.6, 0));
  pole.add(mesh(G('sphere', 0.045, 10, 8), M(0x4a3a2a), 0, 3.7, 0));
  for (let i = 0; i < 5; i++) pole.add(mesh(G('cyl', 0.004, 0.004, 0.12, 4), M(0xc8b890), Math.cos(i) * 0.03, 3.75, Math.sin(i) * 0.03, { rz: Math.cos(i) * 0.6, rx: Math.sin(i) * 0.6, cast: false }));
  c.armR.hand.add(pole);
  const shooter = mesh(G('cyl', 0.012, 0.014, 0.35, 8), M(0x6a5a3a, { rough: 0.5 }), 0, 0, 0, { rx: Math.PI / 2 });
  shooter.visible = false; c.armL.hand.add(shooter);
  c.props = { pole, shooter };
  rest(c); return c;
}

export function sleeper() {
  const c = makeCharacter({ skin: 'rosy', shirt: 0xeee6d4, pants: 0xeee6d4, hair: 0x8a5a2a, hat: 'nightcap', beard: 'stubble', build: 1.05, belly: 0.03 });
  rest(c); return c;
}

export function leechCollector() {
  const c = makeCharacter({ skin: 'tan', shirt: 0xe0d4b8, pants: 0x5a6a7a, hose: 0xc98f66, hair: 0x5a3a20, beard: 'full', boots: 0xc98f66, build: 1.0, cuff: 0xe0d4b8 });
  strawHat(c);
  // rolled trousers: shins are bare (skin) — boots replaced by bare feet colored skin
  const j = P.jar(0x3a4a2a, 1.2); c.armL.hand.add(j); j.position.set(0, -0.1, 0.05);
  const net = new THREE.Group();
  net.add(mesh(G('cyl', 0.015, 0.015, 1.8, 6), M(0x8a6a44), 0, 0.6, 0));
  net.add(mesh(G('torus', 0.2, 0.012, 6, 20), M(0x6a5a3a), 0, -0.45, 0.0, { rx: Math.PI / 2 }));
  net.add(mesh(G('sphere', 0.2, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xd8d0b0, { transparent: true, opacity: 0.5, side: THREE.DoubleSide }), 0, -0.45, 0, { cast: false }));
  c.armR.hand.add(net);
  c.props = { jar: j, net };
  rest(c); return c;
}

export function doctor() {
  const c = makeCharacter({ skin: 'pale', shirt: 0xf0ece0, coat: 0x1a1a22, coatLen: 0.6, pants: 0x1a1a1a, hair: 0xe8e8e8, hairStyle: 'long', beard: undefined, mustache: false, boots: 0x111111, buttons: true, height: 1.02 });
  // spectacles
  for (const sx of [-1, 1]) c.head.add(mesh(G('torus', 0.04, 0.005, 6, 16), M(0xc8a040, { metal: 1, rough: 0.3 }), sx * 0.068, 0.165, 0.19, { cast: false }));
  c.head.add(mesh(G('box', 0.05, 0.006, 0.006), M(0xc8a040, { metal: 1 }), 0, 0.17, 0.195, { cast: false }));
  rest(c); return c;
}

export function king() {
  const c = makeCharacter({ skin: 'rosy', shirt: 0x8a1424, robe: 0xa01828, fur: true, hair: 0xb06a30, beard: 'full', hat: 'crown', build: 1.25, belly: 0.1, height: 1.06 });
  c.chest.add(mesh(G('torus', 0.18, 0.02, 6, 30), M(0xe8b84a, { rough: 0.25, metal: 1 }), 0, 0.45, 0.08, { rx: 1.2 }));
  rest(c); return c;
}

export function groom() {
  const c = makeCharacter({ skin: 'fair', shirt: 0x2a5a3a, coat: 0x1e4a2e, coatLen: 0.3, pants: 0x1a2a1e, hose: 0xe8e0c8, hair: 0x2a1a10, beard: 'pointed', hat: 'tudor', hatColor: 0x161616, ruff: true, chain: true, buttons: true, boots: 0x1a1210, cuff: 0xfaf6ee, build: 0.95, height: 1.03 });
  // gold slashes on sleeves
  for (const a of [c.armL, c.armR]) for (let i = 0; i < 3; i++) a.sh.add(mesh(G('box', 0.02, 0.12, 0.13), M(0xe0b040, { metal: 1, rough: 0.3 }), 0, -0.08 - i * 0.07, 0.0, { ry: i, cast: false }));
  const towel = mesh(G('box', 0.08, 0.5, 0.25), M(0xfaf8f2, { rough: 1, tex: ['fabric', 1, 2] }), 0, -0.15, 0.05);
  towel.visible = false; c.armL.hand.add(towel);
  c.props = { towel };
  rest(c); return c;
}

export function councillor(seed = 0) {
  const cols = [0x1a1a2a, 0x2a1a1a, 0x1a2a2a, 0x2a2a1a];
  const c = makeCharacter({ skin: ['pale', 'rosy', 'fair'][seed % 3], shirt: cols[seed % 4], robe: cols[seed % 4], hair: [0x8a8a8a, 0x3a2a1a, 0xc0c0c0][seed % 3], beard: ['full', 'pointed', undefined][seed % 3], hat: 'tudor', hatColor: 0x111111, ruff: seed % 2 === 0, chain: seed % 2 === 1, build: 1.05 + (seed % 2) * 0.1, belly: seed % 2 ? 0.06 : 0 });
  rest(c); return c;
}

export function turnspitBoy() {
  const c = makeCharacter({ skin: 'rosy', shirt: 0xc8b898, pants: 0x5a4a3a, hose: 0x6a5a4a, hair: 0x8a4a1a, hat: 'beanie', hatColor: 0x7a3a2a, apron: 0xe8e0d0, height: 0.8, build: 0.92 });
  rest(c); return c;
}
export function cook(seed = 0) {
  const c = makeCharacter({ skin: ['rosy', 'tan', 'fair'][seed % 3], shirt: 0xf0ece0, pants: 0x4a3a2a, hair: 0x3a2a1a, hat: 'chef', apron: 0xfaf8f2, build: 1.15 + (seed % 2) * 0.1, belly: 0.08, mustache: seed % 2 === 0, beard: seed % 2 ? 'stubble' : undefined });
  rest(c); return c;
}
export function turnspitDog() { return makeDog({ fur: 0xb07a40, fur2: 0xf0e0c4, ear: 0x6a3e20 }); }

export function pureFinder() {
  const c = makeCharacter({ skin: 'fair', shirt: 0x6a5a4a, robe: 0x4a3e34, hair: 0x9a9a9a, hairStyle: 'bun', hat: 'bonnet', hatColor: 0x3a3028, ribbon: 0x5a2a2a, shawl: 0x7a5a3a, apron: 0xb0a080, build: 0.95, height: 0.96, gloves: 0x2a2018 });
  const b = P.bucket(0x5a3a20); c.armL.hand.add(b); b.position.set(0, -0.33, 0);
  c.props = { bucket: b };
  rest(c); return c;
}
export function tanner() {
  const c = makeCharacter({ skin: 'tan', shirt: 0xc0a888, pants: 0x3a2a1a, hairStyle: 'bald', hair: 0x2a1a10, mustache: true, apron: 0x6a3e20, build: 1.2, belly: 0.06, gloves: 0x4a2a1a });
  rest(c); return c;
}

export function lamplighter() {
  const c = makeCharacter({ skin: 'fair', shirt: 0xd8d0c0, coat: 0x2a3a5a, coatLen: 0.5, pants: 0x1e2430, hair: 0x5a3a20, hat: 'cap', hatColor: 0x1e2430, mustache: true, buttons: true, boots: 0x161210, build: 1.0 });
  const pole = new THREE.Group();
  pole.add(mesh(G('cyl', 0.015, 0.02, 2.6, 8), M(0x6a4a2a), 0, 1.0, 0));
  pole.add(mesh(G('cyl', 0.03, 0.025, 0.12, 8), M(0xc8a040, { metal: 1, rough: 0.3 }), 0, 2.3, 0));
  const flameM = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffb040, emissiveIntensity: 6 });
  const fl = mesh(G('sphere', 0.03, 10, 8), flameM, 0, 2.4, 0, { s: [0.8, 1.7, 0.8], cast: false });
  pole.add(fl);
  c.armR.hand.add(pole);
  const lad = P.ladder(2.6); c.armL.sh.add(lad); lad.position.set(0.15, -0.1, -0.15); lad.rotation.set(0, 0, 0.0); lad.scale.setScalar(0.9); lad.visible = false;
  c.props = { pole, flame: fl, flameM, ladder: lad };
  rest(c); return c;
}
