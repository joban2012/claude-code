// Material helpers with caching, plus small mesh constructors.
import * as THREE from 'three';
import { tex } from './textures.js';

const cache = new Map();

// M(color, {rough, metal, emissive, ei, tex:[name, rx, ry], transparent, opacity, side, flat})
export function M(color, o = {}) {
  const key = JSON.stringify([color, o]);
  if (cache.has(key)) return cache.get(key);
  const p = {
    color: new THREE.Color(color),
    roughness: o.rough ?? 0.75,
    metalness: o.metal ?? 0,
  };
  if (o.emissive !== undefined) { p.emissive = new THREE.Color(o.emissive); p.emissiveIntensity = o.ei ?? 1; }
  if (o.tex) Object.assign(p, tex(o.tex[0], o.tex[1] ?? 1, o.tex[2] ?? 1));
  if (o.tex && o.normalScale) p.normalScale = new THREE.Vector2(o.normalScale, o.normalScale);
  if (o.transparent) { p.transparent = true; p.opacity = o.opacity ?? 0.5; p.depthWrite = o.depthWrite ?? false; }
  if (o.side) p.side = o.side;
  if (o.flat) p.flatShading = true;
  const m = o.physical ? new THREE.MeshPhysicalMaterial({ ...p, transmission: o.transmission ?? 0, ior: 1.4, thickness: 0.1, clearcoat: o.clearcoat ?? 0 }) : new THREE.MeshStandardMaterial(p);
  if (!o.noCache) cache.set(key, m);
  return m;
}
// Unique (uncached) emissive material, for lights that animate independently.
export function glowMat(color, ei = 1) {
  return new THREE.MeshStandardMaterial({ color: 0x000000, emissive: new THREE.Color(color), emissiveIntensity: ei, roughness: 1 });
}
export function basicGlow(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: opacity < 1, opacity, depthWrite: opacity >= 1, toneMapped: false });
}

const gcache = new Map();
export function G(kind, ...args) {
  const key = kind + JSON.stringify(args);
  if (gcache.has(key)) return gcache.get(key);
  const C = {
    box: THREE.BoxGeometry, sphere: THREE.SphereGeometry, cyl: THREE.CylinderGeometry, cap: THREE.CapsuleGeometry,
    cone: THREE.ConeGeometry, torus: THREE.TorusGeometry, plane: THREE.PlaneGeometry, ico: THREE.IcosahedronGeometry,
    dodeca: THREE.DodecahedronGeometry, circle: THREE.CircleGeometry, ring: THREE.RingGeometry,
  }[kind];
  const g = new C(...args);
  gcache.set(key, g);
  return g;
}

export function mesh(geom, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geom, mat);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
  if (o.s !== undefined) { if (Array.isArray(o.s)) m.scale.set(...o.s); else m.scale.setScalar(o.s); }
  m.castShadow = o.cast ?? true;
  m.receiveShadow = o.receive ?? true;
  return m;
}
export function grp(...children) { const g = new THREE.Group(); children.forEach((c) => c && g.add(c)); return g; }
export function at(obj, x = 0, y = 0, z = 0, ry = 0, s = 1) { obj.position.set(x, y, z); obj.rotation.y = ry; obj.scale.setScalar(s); return obj; }

export function lathe(points, segs = 24) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segs);
}

// Merge every mesh in a group by material into a few meshes (fewer draw calls).
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function bake(group, { cast = true, receive = true } = {}) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map();
  const keep = [];
  group.traverse((o) => {
    if (!o.isMesh || o.userData.noBake) { if (o.isMesh || o.isLight || o.isPoints || o.isSprite) keep.push(o); return; }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push(g);
  });
  const out = new THREE.Group();
  out.position.copy(group.position); out.rotation.copy(group.rotation); out.scale.copy(group.scale);
  for (const [m, gs] of buckets) {
    const merged = mergeGeometries(gs, false);
    const me = new THREE.Mesh(merged, m); me.castShadow = cast; me.receiveShadow = receive; out.add(me);
  }
  for (const k of keep) { k.updateMatrixWorld(true); const mw = new THREE.Matrix4().multiplyMatrices(inv, k.matrixWorld); k.parent.remove(k); mw.decompose(k.position, k.quaternion, k.scale); out.add(k); }
  return out;
}
