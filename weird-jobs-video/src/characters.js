// Stylized articulated characters (people and animals) with pose helpers.
// Revision 1: layered period clothing (linen / wool / draped cloth, collars, vests, open coats with lapels,
// belts with buckles, shoes with soles and heels), legs always visible below robes, jointed hands that grip,
// foot-planting walk, and softened whites so fabric detail survives tone mapping.
import * as THREE from 'three';
import { M, G, mesh, lathe, glowMat } from './mat.js';
import { clamp, lerp } from './util.js';

const SKINS = { fair: 0xf2c6a5, rosy: 0xe8b192, tan: 0xc98f66, brown: 0x9a6744, pale: 0xf5d3bd };
// Keep fabric below near-white so ACES + bloom never turns it into a glowing outline.
function soft(c, max = 0.68) { const col = new THREE.Color(c); const h = {}; col.getHSL(h); if (h.l > max) col.setHSL(h.h, h.s, max); return col.getHex(); }
const cloth = (c, kind = 'cloth', rep = 3, ns = 0.8, extra = {}) => M(soft(c), { rough: 0.93, tex: [kind, rep, rep], normalScale: ns, ...extra });

export function makeCharacter(o = {}) {
  const skinC = SKINS[o.skin] ?? o.skin ?? SKINS.fair;
  const skin = M(skinC, { rough: 0.55 });
  const cheek = M(new THREE.Color(skinC).lerp(new THREE.Color(0xd06050), 0.25).getHex(), { rough: 0.5 });
  const shirt = cloth(o.shirt ?? 0x8a6a4a, 'linen', 4, 0.7);
  const pants = cloth(o.pants ?? 0x4a3a2c, 'wool', 4, 0.8);
  const hoseM = cloth(o.hose ?? o.pants ?? 0x4a3a2c, 'wool', 6, 0.5);
  const coatM = o.coat ? cloth(o.coat, 'cloth', 3, 1.0, { side: THREE.DoubleSide }) : null;
  const vestM = o.vest ? cloth(o.vest, 'wool', 4, 0.7, { side: THREE.DoubleSide }) : null;
  const hairM = M(o.hair ?? 0x3a2416, { rough: 0.8 });
  const shoeM = M(o.boots ?? 0x2a1c12, { rough: 0.42, tex: ['leather', 1, 1], normalScale: 0.6 });
  const soleM = M(0x140e0a, { rough: 0.85 });
  const white = M(0xf4f0ea, { rough: 0.25 });
  const pupilM = M(o.eyes ?? 0x2a1a10, { rough: 0.15 });
  const metal = M(o.buckle ?? 0xb8a060, { metal: 1, rough: 0.35 });
  const sleeveM = coatM ?? shirt;
  const bw = o.build ?? 1, H = o.height ?? 1, belly = o.belly ?? 0;
  const breeches = !!o.hose && !o.coat && !o.robe; // Tudor-style breeches with hose below the knee

  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body); body.scale.setScalar(H);
  const hips = new THREE.Group(); hips.position.y = 0.9; body.add(hips);
  const chest = new THREE.Group(); hips.add(chest);

  // ---------- torso (shirt) ----------
  const torsoProfile = [[0.001, -0.14], [0.2, -0.14], [0.205, 0.0], [0.19 + belly, 0.18], [0.2 + belly * 0.6, 0.34], [0.215, 0.46], [0.19, 0.53], [0.11, 0.58], [0.001, 0.6]];
  chest.add(mesh(lathe(torsoProfile.map(([r, y]) => [r * bw, y]), 28), shirt, 0, 0, 0, { s: [1, 1, 0.78] }));
  // shirt collar (skipped when something covers the neck)
  if (!o.ruff && !o.scarf && !o.shawl && o.hat !== 'coif' && !o.robe) {
    chest.add(mesh(G('torus', 0.072, 0.016, 8, 20), shirt, 0, 0.595, 0.0, { rx: Math.PI / 2, s: [1, 0.82, 1] }));
    for (const sx of [-1, 1]) chest.add(mesh(G('box', 0.055, 0.04, 0.012), shirt, sx * 0.032, 0.578, 0.072, { rz: sx * 0.75, rx: -0.25 }));
  }
  // waistcoat: open shell over the shirt, buttons down the front edge
  if (vestM) {
    const g = 0.3;
    const prof = [[0.001, 0.0], [0.212 * bw + belly * 0.6, 0.0], [0.205 * bw + belly, 0.18], [0.214 * bw + belly * 0.6, 0.34], [0.226 * bw, 0.46], [0.2 * bw, 0.53], [0.13 * bw, 0.575]];
    chest.add(mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 26, g, Math.PI * 2 - 2 * g), vestM, 0, 0, 0, { s: [1, 1, 0.8] }));
    for (let i = 0; i < 5; i++) chest.add(mesh(G('sphere', 0.011, 8, 6), metal, Math.sin(g) * 0.21 * bw, 0.06 + i * 0.09, Math.cos(g) * 0.21 * 0.8 + 0.004 + (i < 2 ? belly * 0.5 : 0), { cast: false }));
  }
  // belt with buckle
  if (o.belt !== false && !o.robe) {
    chest.add(mesh(G('torus', 0.2, 0.024, 8, 28), M(o.beltColor ?? 0x2a1a10, { rough: 0.4, tex: ['leather', 1, 1] }), 0, 0.0, 0, { rx: Math.PI / 2, s: [bw, 0.78, 1] }));
    chest.add(mesh(G('box', 0.05, 0.04, 0.012), metal, 0, 0.0, 0.157 + belly * 0.4, { cast: false }));
    chest.add(mesh(G('box', 0.03, 0.022, 0.014), M(0x2a1a10), 0, 0.0, 0.159 + belly * 0.4, { cast: false }));
  }
  // coat: open front with lapels; tails/hem to coatLen below the hips
  if (coatM) {
    const len = o.coatLen ?? 0.55, g = o.coatOpen ?? 0.34;
    const prof = [[0.001, 0.58], [0.13 * bw, 0.575], [0.228 * bw, 0.5], [0.228 * bw + belly * 0.5, 0.3], [0.218 * bw + belly * 0.4, 0.05], [0.245 * bw, -len * 0.5], [0.28 * bw, -len]];
    chest.add(mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 30, g, Math.PI * 2 - 2 * g), coatM, 0, 0, 0, { s: [1, 1, 0.8] }));
    for (const sx of [-1, 1]) {
      chest.add(mesh(G('box', 0.06, 0.24, 0.012), coatM, sx * 0.09 * bw, 0.44, 0.16, { rz: sx * 0.42, rx: -0.12 }));
      chest.add(mesh(G('box', 0.012, 0.6, 0.012), M(soft(o.coatTrim ?? new THREE.Color(o.coat).multiplyScalar(0.65).getHex()), { rough: 0.8 }), sx * Math.sin(g) * 0.23 * bw, 0.25, Math.cos(g) * 0.23 * 0.8, { cast: false }));
    }
    chest.add(mesh(G('box', 0.32 * bw, 0.03, 0.03), coatM, 0, -0.25, -0.2, { cast: false })); // back seam / half belt
    if (o.buttons) for (let i = 0; i < 4; i++) chest.add(mesh(G('sphere', 0.014, 8, 6), metal, Math.sin(g) * 0.235 * bw, 0.08 + i * 0.1, Math.cos(g) * 0.235 * 0.8 + 0.005 + (i < 2 ? belly * 0.5 : 0), { cast: false }));
  } else if (o.buttons) for (let i = 0; i < 4; i++) chest.add(mesh(G('sphere', 0.013, 8, 6), metal, 0, 0.1 + i * 0.11, 0.16 + (i === 0 ? belly * 0.7 : 0), { cast: false }));
  // robe: ends at mid-shin so legs and shoes always show beneath
  if (o.robe) {
    const prof = [[0.001, 0.58], [0.15 * bw, 0.57], [0.26 * bw, 0.48], [0.27 * bw + belly, 0.2], [0.3 * bw + belly * 0.8, -0.18], [0.34 * bw, -0.4], [0.38 * bw, -0.56]];
    chest.add(mesh(lathe(prof, 32), cloth(o.robe, 'cloth', 5, 1.1), 0, 0, 0, { s: [1, 1, 0.85] }));
    chest.add(mesh(G('torus', 0.21 * bw + belly * 0.8, 0.02, 6, 28), M(o.sash ?? 0x3a2414, { rough: 0.6 }), 0, 0.08, 0, { rx: Math.PI / 2, s: [1, 0.85, 1] }));
    if (o.fur) {
      const furM = M(0xd8d0c0, { rough: 1, tex: ['wool', 2, 2], normalScale: 1.4 });
      chest.add(mesh(G('torus', 0.25 * bw, 0.065, 10, 28), furM, 0, 0.52, 0, { rx: Math.PI / 2, s: [1, 0.85, 1] }));
      chest.add(mesh(G('torus', 0.38 * bw, 0.03, 8, 32), furM, 0, -0.55, 0, { rx: Math.PI / 2, s: [1, 0.85, 1] }));
    }
  }
  if (o.apron) {
    const am = cloth(o.apron, 'linen', 3, 0.6);
    chest.add(mesh(G('box', 0.34, o.robe ? 0.75 : 0.72, 0.02), am, 0, -0.06, 0.176 + belly * 0.8));
    chest.add(mesh(G('torus', 0.205 * bw, 0.012, 6, 28), am, 0, 0.02, 0, { rx: Math.PI / 2, s: [1, 0.8, 1] }));
    chest.add(mesh(G('box', 0.012, 0.25, 0.01), am, 0.1, 0.45, 0.17, { rz: -0.3, cast: false }));
    chest.add(mesh(G('box', 0.012, 0.25, 0.01), am, -0.1, 0.45, 0.17, { rz: 0.3, cast: false }));
    chest.add(mesh(G('box', 0.12, 0.08, 0.012), am, 0.07, -0.18, 0.19 + belly * 0.8, { cast: false })); // pocket
  }
  if (o.ruff) for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; chest.add(mesh(G('sphere', 0.05, 10, 8), M(0xe4ded2, { rough: 0.9, tex: ['linen', 1, 1] }), Math.cos(a) * 0.11, 0.6, Math.sin(a) * 0.1, { s: [1, 0.6, 1] })); }
  if (o.chain) { chest.add(mesh(G('torus', 0.16, 0.014, 6, 30), M(0xd8b04a, { rough: 0.3, metal: 1 }), 0, 0.48, 0.07, { rx: 1.2 })); chest.add(mesh(G('cyl', 0.035, 0.035, 0.012, 16), M(0xd8b04a, { rough: 0.3, metal: 1 }), 0, 0.33, 0.17, { rx: 1.4, cast: false })); }
  if (o.scarf) { chest.add(mesh(G('torus', 0.1, 0.04, 8, 20), cloth(o.scarf, 'wool', 2, 1), 0, 0.57, 0.01, { rx: Math.PI / 2 })); chest.add(mesh(G('box', 0.07, 0.22, 0.03), cloth(o.scarf, 'wool', 1, 1), 0.06, 0.44, 0.15, { rz: 0.15, cast: false })); }
  if (o.shawl) chest.add(mesh(lathe([[0.001, 0.62], [0.14, 0.6], [0.25, 0.48], [0.27, 0.3], [0.22, 0.25]], 24), cloth(o.shawl, 'wool', 3, 1, { side: THREE.DoubleSide }), 0, 0, 0, { s: [bw, 1, 0.82] }));

  // ---------- neck + head ----------
  chest.add(mesh(G('cyl', 0.06, 0.07, 0.12, 12), skin, 0, 0.63, 0));
  const head = new THREE.Group(); head.position.y = 0.69; chest.add(head);
  const hs = 0.19;
  head.add(mesh(G('sphere', hs, 32, 24), skin, 0, 0.13, 0, { s: [0.98, 1.06, 1] }));
  head.add(mesh(G('sphere', 0.044, 16, 12), cheek, 0, 0.115, 0.18, { s: [o.noseW ?? 0.95, 1, 1.25] }));
  head.add(mesh(G('sphere', 0.07, 16, 10), skin, 0, 0.02, 0.1, { s: [1.1, 0.7, 1.0], cast: false })); // jaw / chin
  for (const sx of [-1, 1]) {
    head.add(mesh(G('sphere', 0.045, 12, 10), skin, sx * 0.18, 0.12, -0.005, { s: [0.45, 1, 0.8] }));
    head.add(mesh(G('sphere', 0.022, 8, 6), cheek, sx * 0.192, 0.12, 0.005, { s: [0.4, 1, 0.8], cast: false })); // inner ear
    head.add(mesh(G('sphere', 0.04, 12, 10), cheek, sx * 0.095, 0.08, 0.128, { s: [1, 0.7, 0.5], cast: false }));
  }
  const eyes = [], lids = [], brows = [], pupils = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(sx * 0.07, 0.17, 0.138); head.add(eye);
    eye.add(mesh(G('sphere', 0.043, 16, 12), white, 0, 0, 0, { cast: false }));
    const pup = mesh(G('sphere', 0.025, 12, 10), pupilM, 0, 0, 0.029, { cast: false }); eye.add(pup); pupils.push(pup);
    pup.add(mesh(G('sphere', 0.006, 6, 6), M(0xffffff, { emissive: 0xffffff, ei: 0.4 }), 0.007, 0.008, 0.017, { cast: false }));
    const lid = new THREE.Group(); eye.add(lid);
    lid.add(mesh(new THREE.SphereGeometry(0.048, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), skin, 0, 0, 0, { cast: false }));
    lids.push(lid); eyes.push(eye);
    const brow = mesh(G('cap', 0.013, 0.06, 4, 8), hairM, sx * 0.072, 0.232, 0.165, { rz: Math.PI / 2, cast: false });
    head.add(brow); brows.push(brow);
  }
  const mouth = new THREE.Group(); mouth.position.set(0, 0.04, 0.172); head.add(mouth);
  const smile = mesh(G('torus', 0.04, 0.009, 6, 16, Math.PI), M(0x5a1e1a, { rough: 0.5 }), 0, 0.01, 0, { rz: Math.PI, cast: false });
  mouth.add(smile);
  const mouthO = mesh(G('sphere', 0.026, 12, 10), M(0x3a0e0c, { rough: 0.6 }), 0, 0, -0.006, { s: [0.85, 1.1, 0.22], cast: false });
  mouthO.visible = false; mouth.add(mouthO);

  // hair: cap, fringe, sideburns (hidden under full-cover hats)
  const covered = ['coif', 'bonnet', 'beanie', 'chef', 'nightcap'].includes(o.hat);
  if (o.hairStyle !== 'bald' && !covered) {
    head.add(mesh(new THREE.SphereGeometry(hs * 1.05, 28, 16, 0, Math.PI * 2, 0, o.hairStyle === 'long' ? 2.1 : 1.5), hairM, 0, 0.135, -0.018, { rx: -0.42, s: [1.0, 1.07, 1.0] }));
    head.add(mesh(G('sphere', 0.07, 12, 8), hairM, 0.04, 0.29, 0.12, { s: [1.6, 0.45, 0.7], rz: -0.2, cast: false }));
    for (const sx of [-1, 1]) head.add(mesh(G('box', 0.025, 0.08, 0.05), hairM, sx * 0.172, 0.15, 0.05, { cast: false }));
  }
  if (o.hairStyle === 'bald') for (const sx of [-1, 1]) head.add(mesh(G('sphere', 0.06, 10, 8), hairM, sx * 0.16, 0.13, -0.08, { s: [0.5, 0.8, 1.2], cast: false }));
  if (o.hairStyle === 'bun') head.add(mesh(G('sphere', 0.08, 12, 10), hairM, 0, 0.27, -0.14));
  if (o.beard) {
    if (o.beard === 'full') head.add(mesh(G('sphere', 0.15, 20, 14), hairM, 0, 0.0, 0.07, { s: [1.15, 1.0, 0.85] }));
    if (o.beard === 'pointed') head.add(mesh(G('cone', 0.1, 0.2, 14), hairM, 0, -0.04, 0.12, { rx: Math.PI + 0.35 }));
    head.add(mesh(G('cap', 0.018, 0.08, 4, 8), hairM, 0, 0.075, 0.18, { rz: Math.PI / 2, cast: false }));
    if (o.beard !== 'stubble') mouth.position.z = 0.19;
  }
  if (o.mustache) head.add(mesh(G('cap', 0.02, 0.09, 4, 8), hairM, 0, 0.075, 0.185, { rz: Math.PI / 2, cast: false }));

  // ---------- hats (brims + bands) ----------
  const hatM = M(soft(o.hatColor ?? 0x2b2320), { rough: 0.85, tex: ['wool', 2, 2], normalScale: 0.6 });
  const bandM = M(o.band ?? 0x1a1210, { rough: 0.5 });
  const hat = new THREE.Group(); head.add(hat);
  switch (o.hat) {
    case 'cap':
      hat.add(mesh(G('sphere', 0.205, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hatM, 0, 0.255, -0.01, { s: [1.08, 0.5, 1.1] }));
      hat.add(mesh(G('cyl', 0.2, 0.21, 0.07, 24), hatM, 0, 0.24, -0.01, { s: [1.04, 1, 1.06] }));
      hat.add(mesh(G('cyl', 0.13, 0.13, 0.015, 20), hatM, 0, 0.225, 0.15, { s: [1.1, 1, 0.8], rx: 0.2 }));
      hat.add(mesh(G('sphere', 0.015, 8, 6), hatM, 0, 0.36, 0.0, { cast: false }));
      break;
    case 'top':
      hat.add(mesh(G('cyl', 0.135, 0.125, 0.27, 24), hatM, 0, 0.42, -0.01));
      hat.add(mesh(G('cyl', 0.22, 0.22, 0.015, 28), hatM, 0, 0.29, -0.01, { s: [1, 1, 0.85] }));
      hat.add(mesh(G('torus', 0.22, 0.012, 6, 28), hatM, 0, 0.3, -0.01, { rx: Math.PI / 2, s: [1, 0.85, 1] }));
      hat.add(mesh(G('cyl', 0.137, 0.137, 0.04, 24), bandM, 0, 0.32, -0.01));
      break;
    case 'coif':
      hat.add(mesh(G('sphere', 0.232, 24, 14, 0, Math.PI * 2, 0, 1.85), hatM, 0, 0.135, -0.03, { rx: -0.62 }));
      hat.add(mesh(G('torus', 0.17, 0.018, 6, 24), hatM, 0, 0.17, 0.08, { rx: 1.0, cast: false }));
      chest.add(mesh(lathe([[0.001, 0.68], [0.12, 0.66], [0.27, 0.53], [0.3, 0.42], [0.001, 0.42]], 20), hatM, 0, 0, 0, { s: [1, 1, 0.85] }));
      break;
    case 'bonnet':
      hat.add(mesh(G('sphere', 0.225, 24, 14, 0, Math.PI * 2, 0, 1.75), hatM, 0, 0.13, -0.035, { rx: -0.75 }));
      hat.add(mesh(G('torus', 0.2, 0.02, 6, 24), M(o.ribbon ?? 0x7a2a3a, { rough: 0.6 }), 0, 0.12, 0.04, { rx: 0.9 }));
      hat.add(mesh(G('box', 0.04, 0.14, 0.01), M(o.ribbon ?? 0x7a2a3a, { rough: 0.6 }), 0.08, -0.02, 0.12, { rz: 0.3, cast: false }));
      break;
    case 'crown': {
      const gold = M(0xe0b040, { rough: 0.28, metal: 1 });
      hat.add(mesh(G('cyl', 0.16, 0.15, 0.1, 24, 1, true), gold, 0, 0.32, 0));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        hat.add(mesh(G('cone', 0.03, 0.09, 8), gold, Math.cos(a) * 0.155, 0.41, Math.sin(a) * 0.155));
        hat.add(mesh(G('sphere', 0.018, 8, 6), M(i % 2 ? 0xc0182a : 0x2050c0, { rough: 0.1, metal: 0.3 }), Math.cos(a + 0.4) * 0.16, 0.32, Math.sin(a + 0.4) * 0.16, { cast: false }));
      }
      hat.add(mesh(G('sphere', 0.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x8a1020, { rough: 0.8, tex: ['wool', 1, 1] }), 0, 0.33, 0, { s: [1, 0.6, 1] }));
      hat.add(mesh(G('torus', 0.16, 0.022, 8, 24), M(0xd8d0c0, { rough: 1, tex: ['wool', 1, 1] }), 0, 0.27, 0, { rx: Math.PI / 2 }));
      break;
    }
    case 'tudor':
      hat.add(mesh(G('cyl', 0.24, 0.24, 0.04, 28), hatM, 0.0, 0.31, 0, { rz: 0.15, rx: -0.1 }));
      hat.add(mesh(G('sphere', 0.16, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hatM, 0, 0.3, 0, { s: [1, 0.5, 1] }));
      hat.add(mesh(G('torus', 0.16, 0.012, 6, 24), M(0xd8b04a, { metal: 1, rough: 0.35 }), 0, 0.31, 0, { rx: Math.PI / 2, rz: 0.15, cast: false }));
      hat.add(mesh(G('sphere', 0.05, 12, 8), M(0xe4ded2, { rough: 0.9 }), 0.16, 0.36, -0.04, { s: [0.5, 0.5, 3.0], ry: 0.6, rx: -0.5 }));
      hat.add(mesh(G('sphere', 0.02, 8, 6), M(0xf0c040, { metal: 1, rough: 0.2 }), 0.12, 0.33, 0.1));
      break;
    case 'chef':
      hat.add(mesh(G('cyl', 0.17, 0.15, 0.12, 20), M(0xe0dcd2, { rough: 0.95, tex: ['linen', 2, 2] }), 0, 0.33, 0));
      hat.add(mesh(G('sphere', 0.19, 20, 12), M(0xe0dcd2, { rough: 0.95, tex: ['cloth', 2, 2] }), 0, 0.45, 0, { s: [1, 0.6, 1] }));
      break;
    case 'beanie':
      hat.add(mesh(G('sphere', 0.205, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), hatM, 0, 0.17, -0.01, { s: [1, 0.9, 1] }));
      hat.add(mesh(G('torus', 0.198, 0.03, 8, 24), hatM, 0, 0.18, -0.01, { rx: Math.PI / 2 }));
      break;
    case 'nightcap':
      hat.add(mesh(G('cone', 0.2, 0.45, 16), M(0xd8d2c2, { rough: 1, tex: ['linen', 2, 2] }), 0.05, 0.38, -0.08, { rz: -0.6, rx: -0.3 }));
      hat.add(mesh(G('sphere', 0.045, 10, 8), M(0xd8d2c2), 0.24, 0.5, -0.15));
      break;
  }

  // ---------- arms with jointed hands ----------
  const handMat = o.gloves ? M(o.gloves, { rough: 0.6, tex: ['leather', 1, 1] }) : skin;
  const arm = (sx) => {
    const sh = new THREE.Group(); sh.position.set(sx * 0.235 * bw, 0.49, 0); chest.add(sh);
    sh.add(mesh(G('sphere', 0.07, 14, 10), sleeveM, 0, 0, 0));
    sh.add(mesh(G('cap', 0.062, 0.22, 6, 12), sleeveM, 0, -0.15, 0));
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
    el.add(mesh(G('sphere', 0.058, 10, 8), sleeveM, 0, 0, 0, { cast: false }));
    el.add(mesh(G('cap', 0.054, 0.2, 6, 12), sleeveM, 0, -0.13, 0));
    el.add(mesh(G('cyl', 0.06, 0.066, 0.05, 12), M(soft(o.cuff ?? 0xd8d0c0), { rough: 0.9, tex: ['linen', 1, 1] }), 0, -0.25, 0));
    if (coatM) el.add(mesh(G('torus', 0.06, 0.012, 6, 16), coatM, 0, -0.23, 0, { rx: Math.PI / 2, cast: false }));
    const hand = new THREE.Group(); hand.position.y = -0.3; el.add(hand);
    hand.add(mesh(G('sphere', 0.05, 14, 10), handMat, 0, -0.03, 0, { s: [0.82, 0.95, 0.5] }));
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const pv = new THREE.Group(); pv.position.set((-0.027 + i * 0.018) * sx, -0.07, 0.004); hand.add(pv);
      pv.add(mesh(G('cap', 0.0105, i === 0 || i === 3 ? 0.032 : 0.04, 4, 8), handMat, 0, -0.024, 0, { cast: false }));
      fingers.push(pv);
    }
    const th = new THREE.Group(); th.position.set(sx * -0.036, -0.03, 0.018); hand.add(th);
    th.add(mesh(G('cap', 0.012, 0.035, 4, 8), handMat, 0, -0.02, 0, { cast: false }));
    th.rotation.z = sx * 0.7;
    return { sh, el, hand, fingers, thumb: th };
  };
  const armL = arm(1), armR = arm(-1);

  // ---------- legs with shoes ----------
  const leg = (sx) => {
    const hip = new THREE.Group(); hip.position.set(sx * 0.1 * bw, -0.02, 0); hips.add(hip);
    hip.add(mesh(G('cap', 0.08, 0.3, 6, 12), breeches ? pants : pants, 0, -0.2, 0));
    const knee = new THREE.Group(); knee.position.y = -0.42; hip.add(knee);
    knee.add(mesh(G('sphere', 0.07, 10, 8), breeches ? pants : pants, 0, 0, 0, { cast: false }));
    knee.add(mesh(G('cap', 0.064, 0.28, 6, 12), breeches || o.robe ? hoseM : pants, 0, -0.19, 0));
    if (breeches) knee.add(mesh(G('torus', 0.068, 0.014, 6, 16), pants, 0, -0.03, 0, { rx: Math.PI / 2, cast: false }));
    else if (!o.robe) knee.add(mesh(G('torus', 0.068, 0.012, 6, 16), pants, 0, -0.36, 0, { rx: Math.PI / 2, cast: false })); // trouser hem
    const foot = new THREE.Group(); foot.position.y = -0.42; knee.add(foot);
    foot.add(mesh(G('cap', 0.06, 0.1, 6, 12), shoeM, 0, 0.0, 0.05, { rx: Math.PI / 2, s: [1, 1, 0.78] }));
    foot.add(mesh(G('cyl', 0.07, 0.068, 0.1, 12), shoeM, 0, 0.05, 0));
    foot.add(mesh(G('box', 0.125, 0.022, 0.26), soleM, 0, -0.037, 0.04));
    foot.add(mesh(G('box', 0.11, 0.035, 0.07), soleM, 0, -0.03, -0.065));
    if (o.tallBoots) foot.add(mesh(G('cyl', 0.075, 0.072, 0.22, 12), shoeM, 0, 0.16, 0));
    else foot.add(mesh(G('box', 0.04, 0.018, 0.012), o.shoeBuckle ? metal : soleM, 0, 0.06, 0.1, { rx: -0.6, cast: false }));
    return { hip, knee, foot };
  };
  const legL = leg(1), legR = leg(-1);

  const rig = { root, body, hips, chest, head, hat, armL, armR, legL, legR, lids, brows, pupils, eyes, smile, mouthO, mouth, H };
  rig.baseHipY = 0.9;
  rest(rig);
  setFace(rig, { lid: 0, brow: 0, mouth: 'smile' });
  return rig;
}

// Curl the fingers: k 0 open .. 1 closed fist (gripping a handle or pole).
export function setGrip(rig, side, k) {
  const a = side === 'L' ? rig.armL : rig.armR;
  a.fingers.forEach((f, i) => (f.rotation.x = -k * (1.45 + (i === 3 ? 0.15 : 0))));
  a.thumb.rotation.x = -k * 0.9;
}

export function setFace(rig, { lid = 0, brow = 0, mouth = 'smile', look = [0, 0], browY = 0 } = {}) {
  for (const l of rig.lids) { l.rotation.x = lerp(-0.2, 1.45, clamp(lid)); l.visible = lid > 0.04; }
  rig.brows.forEach((b, i) => { const s = i === 0 ? 1 : -1; b.rotation.z = Math.PI / 2 + s * brow * 0.35; b.position.y = 0.232 + browY * 0.03 - Math.abs(brow) * 0.006; });
  for (const p of rig.pupils) { p.position.x = look[0] * 0.012; p.position.y = look[1] * 0.012; }
  rig.mouthO.visible = mouth === 'o';
  rig.smile.visible = mouth !== 'o';
  rig.smile.rotation.z = mouth === 'frown' ? 0 : Math.PI;
  rig.smile.scale.set(mouth === 'grin' ? 1.4 : 1, mouth === 'flat' ? 0.15 : mouth === 'grin' ? 1.3 : 1, 1);
  rig.smile.position.y = mouth === 'frown' ? -0.02 : 0.01;
}

export function rest(rig) {
  for (const a of [rig.armL, rig.armR]) { a.sh.rotation.set(0, 0, 0); a.el.rotation.set(0, 0, 0); a.hand.rotation.set(0, 0, 0); }
  for (const l of [rig.legL, rig.legR]) { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); l.foot.rotation.set(0, 0, 0); }
  rig.armL.sh.rotation.z = 0.12; rig.armR.sh.rotation.z = -0.12;
  rig.armL.el.rotation.x = -0.12; rig.armR.el.rotation.x = -0.12;
  rig.chest.rotation.set(0, 0, 0); rig.head.rotation.set(0, 0, 0); rig.hips.position.y = rig.baseHipY; rig.hips.rotation.set(0, 0, 0);
  if (rig.armL.fingers) { setGrip(rig, 'L', 0.3); setGrip(rig, 'R', 0.3); }
}

export function idle(rig, t, amt = 1) {
  const b = Math.sin(t * 1.7) * 0.012 * amt;
  rig.chest.scale.set(1 + b, 1 + b * 0.5, 1 + b);
  rig.head.rotation.x += Math.sin(t * 0.9) * 0.02 * amt;
  rig.head.rotation.y += Math.sin(t * 0.43) * 0.04 * amt;
}

// Leg reach (hip to sole) for given hip/knee angles, in body units.
const legExt = (h, k) => 0.02 + 0.42 * Math.cos(h) + 0.42 * Math.cos(h + k) + 0.048;
const REST_EXT = legExt(0, 0);

// Hips drop so the lower foot always touches the ground; stance foot stays flat.
export function plantFeet(rig) {
  const eL = legExt(rig.legL.hip.rotation.x, rig.legL.knee.rotation.x), eR = legExt(rig.legR.hip.rotation.x, rig.legR.knee.rotation.x);
  rig.hips.position.y = rig.baseHipY - (REST_EXT - Math.max(eL, eR));
}

// Walk cycle; phase in radians. Use walkDist for exact foot planting against distance travelled.
export function walk(rig, phase, amt = 1, { armSwing = 1, heavy = 0 } = {}) {
  const s = Math.sin(phase), c = Math.cos(phase), A = 0.45 * amt;
  const hL = -s * A, hR = s * A;
  const kL = c > 0 ? Math.sin(Math.min(1, c) * Math.PI / 2) * 0.95 * amt : 0.06 * amt;
  const kR = c < 0 ? Math.sin(Math.min(1, -c) * Math.PI / 2) * 0.95 * amt : 0.06 * amt;
  rig.legL.hip.rotation.x = hL; rig.legR.hip.rotation.x = hR;
  rig.legL.knee.rotation.x = kL; rig.legR.knee.rotation.x = kR;
  rig.legL.foot.rotation.x = -(hL + kL) * (c > 0 ? 0.55 : 1);
  rig.legR.foot.rotation.x = -(hR + kR) * (c < 0 ? 0.55 : 1);
  rig.armL.sh.rotation.x = s * 0.42 * amt * armSwing;
  rig.armR.sh.rotation.x = -s * 0.42 * amt * armSwing;
  rig.armL.el.rotation.x = -0.25 * amt * armSwing - 0.1; rig.armR.el.rotation.x = -0.25 * amt * armSwing - 0.1;
  plantFeet(rig);
  rig.hips.position.y -= heavy * 0.03;
  rig.hips.rotation.y = s * 0.08 * amt;
  rig.chest.rotation.y = -s * 0.12 * amt;
  rig.chest.rotation.x = 0.04 * amt + heavy * 0.2;
  rig.chest.rotation.z = c * 0.02 * amt;
}
// Distance covered by one full walk cycle (two steps) at stride amt.
export const strideLen = (rig, amt = 1) => 4 * 0.84 * Math.sin(0.45 * amt) * rig.H;
export function walkDist(rig, dist, amt = 1, opts) {
  if (!(amt > 0.02) || !Number.isFinite(dist)) { walk(rig, 0, 0, opts); return; } // standing still: no zero-stride division
  walk(rig, (dist / strideLen(rig, amt)) * Math.PI * 2, amt, opts);
}

const _v = new THREE.Vector3();
export function lookAtWorld(rig, target, amt = 1) {
  rig.head.updateWorldMatrix(true, false);
  const hp = new THREE.Vector3().setFromMatrixPosition(rig.head.matrixWorld);
  const parentQ = new THREE.Quaternion(); rig.head.parent.getWorldQuaternion(parentQ);
  _v.copy(target).sub(hp).normalize().applyQuaternion(parentQ.clone().invert());
  const yaw = clamp(Math.atan2(_v.x, _v.z), -1.1, 1.1), pitch = clamp(-Math.asin(clamp(_v.y, -1, 1)), -0.6, 0.6);
  rig.head.rotation.y = lerp(rig.head.rotation.y, yaw, amt);
  rig.head.rotation.x = lerp(rig.head.rotation.x, pitch, amt);
}

// ---------- Leech: one deformable body, flattened, segmented, tapered, suckers at both ends ----------
export function makeLeech() {
  const L = 0.3, rings = 48, around = 18;
  const pos = [], col = [], sArr = [], idx = [];
  const dark = new THREE.Color(0x231f14), olive = new THREE.Color(0x3a3a1e), orange = new THREE.Color(0x9a5a22);
  for (let i = 0; i <= rings; i++) {
    const s = i / rings;
    const taper = Math.pow(Math.sin(Math.PI * (0.04 + s * 0.92)), 0.55) * (s > 0.5 ? 1.0 : 0.82 + 0.18 * (s / 0.5));
    const ridge = 1 + 0.06 * Math.sin(s * rings * Math.PI);
    const w = 0.03 * taper * ridge, h = 0.011 * taper * ridge;
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      pos.push(ca * w, sa * h, s * L);
      sArr.push(s);
      const side = Math.abs(ca) > 0.82 && Math.abs(sa) < 0.6 ? 1 : 0; // lateral orange stripe
      const top = sa > 0 ? 1 : 0;
      const c = (top ? dark : olive).clone().lerp(orange, side * 0.75);
      if (top && Math.abs(ca) < 0.25 && Math.floor(s * rings) % 6 === 0) c.lerp(orange, 0.3); // faint dorsal flecks
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < around; j++) {
    const a = i * (around + 1) + j, b = a + around + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.12 });
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
  // suckers: small discs at both ends
  const sk = M(0x2a2418, { rough: 0.3 });
  const front = mesh(G('sphere', 0.012, 10, 8), sk, 0, -0.002, L * 0.985, { s: [1.1, 0.55, 0.8], cast: false });
  const back = mesh(G('sphere', 0.02, 12, 8), sk, 0, -0.004, L * 0.02, { s: [1.2, 0.5, 0.9], cast: false });
  m.add(front, back);
  m.userData = { base: geo.attributes.position.array.slice(), s: sArr, L, front, back };
  const g = new THREE.Group(); g.add(m); g.userData.body = m;
  return g;
}
// mode 'swim': dorso-ventral travelling wave; 'inch': inch-worm loop on a surface.
export function leechWiggle(l, t, amp = 1, mode = 'swim') {
  const m = l.userData.body, { base, s, L, front, back } = m.userData;
  const p = m.geometry.attributes.position;
  let arch = 0, squash = 1;
  if (mode === 'inch') { const c = (t * 0.9) % 1; arch = Math.sin(c * Math.PI) * 0.06 * amp; squash = 1 - Math.sin(c * Math.PI) * 0.35 * amp; }
  for (let i = 0; i < p.count; i++) {
    const si = s[i];
    let x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
    if (mode === 'swim') { y += Math.sin((si * 1.4 - t * 1.6) * Math.PI * 2) * 0.018 * amp * (0.4 + si * 0.6); x += Math.sin((si * 0.7 - t * 0.5) * Math.PI * 2) * 0.006 * amp; }
    else { z = z * squash; y += Math.sin(si * Math.PI) * arch; }
    p.setXYZ(i, x, y, z);
  }
  p.needsUpdate = true; m.geometry.computeVertexNormals();
  const fz = mode === 'inch' ? L * 0.985 * squash : L * 0.985;
  front.position.z = fz; front.position.y = mode === 'swim' ? Math.sin((1.4 - t * 1.6) * Math.PI * 2) * 0.018 * amp : 0;
  back.position.y = mode === 'swim' ? Math.sin((0.03 - t * 1.6) * Math.PI * 2) * 0.018 * amp * 0.4 : 0;
}

// ---------- Pigeon ----------
export function makePigeon(seed = 0) {
  const g = new THREE.Group();
  const grey = M(0x7a8496, { rough: 0.75, tex: ['wool', 1, 1], normalScale: 0.4 });
  const dark = M(0x4a5262, { rough: 0.75 });
  const neck = new THREE.MeshPhysicalMaterial({ color: 0x4a6a5a, roughness: 0.35, iridescence: 1, iridescenceIOR: 1.8, sheen: 0.6, sheenColor: new THREE.Color(0x9a5aa8) });
  const body = new THREE.Group(); body.position.y = 0.1; g.add(body);
  body.add(mesh(G('sphere', 0.08, 16, 12), grey, 0, 0, 0, { s: [0.85, 0.8, 1.35] }));
  for (const sx of [-1, 1]) {
    const w = mesh(G('sphere', 0.065, 12, 8), grey, sx * 0.05, 0.02, -0.02, { s: [0.35, 0.6, 1.5], cast: false }); body.add(w);
    body.add(mesh(G('box', 0.004, 0.012, 0.06), dark, sx * 0.072, 0.03, -0.03, { cast: false }));
    body.add(mesh(G('box', 0.004, 0.012, 0.06), dark, sx * 0.072, 0.015, -0.05, { cast: false }));
  }
  body.add(mesh(G('box', 0.07, 0.012, 0.09), dark, 0, 0.0, -0.14, { rx: 0.2 }));
  body.add(mesh(G('box', 0.072, 0.013, 0.02), M(0x2a2e36), 0, -0.004, -0.18, { rx: 0.2, cast: false }));
  const headG = new THREE.Group(); headG.position.set(0, 0.05, 0.09); body.add(headG);
  headG.add(mesh(G('sphere', 0.042, 12, 10), neck, 0, 0.0, 0, { s: [0.9, 1.1, 0.9] }));
  headG.add(mesh(G('sphere', 0.034, 12, 10), grey, 0, 0.05, 0.02));
  headG.add(mesh(G('cone', 0.008, 0.03, 6), M(0x2a2420, { rough: 0.4 }), 0, 0.045, 0.065, { rx: Math.PI / 2 }));
  headG.add(mesh(G('sphere', 0.009, 8, 6), M(0xe8e4dc, { rough: 0.6 }), 0, 0.055, 0.045, { s: [1, 0.6, 1], cast: false }));
  for (const sx of [-1, 1]) { headG.add(mesh(G('sphere', 0.008, 8, 6), M(0xd86a1a, { rough: 0.2 }), sx * 0.025, 0.06, 0.035, { cast: false })); }
  const legs = [];
  for (const sx of [-1, 1]) {
    const lg = new THREE.Group(); lg.position.set(sx * 0.025, 0.06, 0.01); g.add(lg);
    lg.add(mesh(G('cyl', 0.005, 0.005, 0.06, 5), M(0xc86a6a, { rough: 0.6 }), 0, -0.03, 0, { cast: false }));
    for (const a of [-0.5, 0, 0.5]) lg.add(mesh(G('cyl', 0.003, 0.003, 0.03, 4), M(0xc86a6a), Math.sin(a) * 0.012, -0.06, 0.012, { rx: Math.PI / 2, rz: a, cast: false }));
    legs.push(lg);
  }
  g.userData = { body, head: headG, legs, seed };
  return g;
}
// Peck, bob, hop — deterministic from t.
export function pigeonAct(p, t) {
  const sd = p.userData.seed, c = (t * 0.8 + sd * 0.37) % 1;
  const peck = c < 0.25 ? Math.sin((c / 0.25) * Math.PI) : 0;
  p.userData.head.rotation.x = peck * 1.0;
  p.userData.head.position.z = 0.09 + Math.sin(t * 6 + sd) * 0.01 * (1 - peck);
  p.userData.body.rotation.x = peck * 0.35;
  const hop = c > 0.6 && c < 0.75 ? Math.sin(((c - 0.6) / 0.15) * Math.PI) : 0;
  p.userData.body.position.y = 0.1 + hop * 0.05;
  p.userData.legs.forEach((l) => (l.position.y = 0.06 + hop * 0.05));
  return hop;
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

// ---------- Two-bone arm IK: put the hand (grip point) on a world-space target ----------
const _t = new THREE.Vector3(), _u = new THREE.Vector3(), _h = new THREE.Vector3(), _w = new THREE.Vector3(), _n = new THREE.Vector3(), _vv = new THREE.Vector3(), _z = new THREE.Vector3(), _m4 = new THREE.Matrix4();
export function reachArm(rig, side, targetWorld, hint) {
  const a = side === 'L' ? rig.armL : rig.armR, sx = side === 'L' ? 1 : -1;
  rig.root.updateMatrixWorld(true);
  _t.copy(targetWorld); rig.chest.worldToLocal(_t); _t.sub(a.sh.position);
  const A = 0.3, B = 0.335; // upper arm, forearm to palm centre
  const D = clamp(_t.length(), 0.08, A + B - 0.002);
  _u.copy(_t).normalize();
  _h.set(...(hint ?? [sx * 0.6, -1, -0.5])).normalize();
  _w.copy(_h).addScaledVector(_u, -_h.dot(_u)); if (_w.lengthSq() < 1e-6) _w.set(0, -1, 0); _w.normalize();
  const alpha = Math.acos(clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1));
  const elbow = Math.PI - Math.acos(clamp((A * A + B * B - D * D) / (2 * A * B), -1, 1));
  _vv.copy(_u).multiplyScalar(Math.cos(alpha)).addScaledVector(_w, Math.sin(alpha)).normalize(); // upper-arm direction
  _n.crossVectors(_u, _h).normalize();
  const Y = _vv.clone().negate();
  let X = _n.clone(); _z.crossVectors(X, Y);
  const toTarget = _u.clone().addScaledVector(_vv, -_u.dot(_vv));
  if (_z.dot(toTarget) < 0) { X.negate(); _z.crossVectors(X, Y); }
  _m4.makeBasis(X, Y, _z);
  a.sh.quaternion.setFromRotationMatrix(_m4);
  a.el.rotation.set(-elbow, 0, 0);
  a.hand.rotation.set(0, 0, 0);
}
