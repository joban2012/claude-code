// Sky, particles, fire, smoke, fog, water — all driven by t.
import * as THREE from 'three';
import { softSprite, puffSprite, tex } from './textures.js';
import { rng, noise1, fbm1 } from './util.js';
import { glowMat, mesh, G } from './mat.js';

export function sky(o = {}) {
  const u = {
    top: { value: new THREE.Color(o.top ?? 0x2a5aa8) }, mid: { value: new THREE.Color(o.mid ?? 0x8ab8e8) },
    bot: { value: new THREE.Color(o.bot ?? 0xe8d8c0) }, sunDir: { value: new THREE.Vector3(...(o.sunDir ?? [0.3, 0.3, -1])).normalize() },
    sunCol: { value: new THREE.Color(o.sunCol ?? 0xfff0d0) }, sunSize: { value: o.sunSize ?? 0.0 }, glow: { value: o.glow ?? 0.4 },
    stars: { value: o.stars ?? 0 }, clouds: { value: o.clouds ?? 0.0 }, cloudCol: { value: new THREE.Color(o.cloudCol ?? 0xffffff) }, time: { value: 0 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 top,mid,bot,sunDir,sunCol,cloudCol; uniform float sunSize,glow,stars,clouds,time; varying vec3 vD;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
      void main(){ vec3 d=normalize(vD); float y=d.y;
        vec3 c = y>0. ? mix(mid, top, pow(clamp(y,0.,1.),0.6)) : mix(mid, bot, clamp(-y*4.,0.,1.));
        c = mix(c, bot, smoothstep(0.12, -0.02, y)*0.6);
        float sd = max(dot(d, sunDir), 0.);
        c += sunCol * pow(sd, 8.) * glow * 0.6 + sunCol * pow(sd, 64.) * glow * 0.7;
        c += sunCol * smoothstep(1.-sunSize*0.002-0.0004, 1.-sunSize*0.002, sd) * 1.6 * step(0.0001,sunSize);
        if (stars > 0.) { vec2 sp = vec2(atan(d.z,d.x)*80., d.y*160.); vec2 ip=floor(sp); float s=h(ip); float tw=0.6+0.4*sin(time*2.+s*40.);
          float st = step(0.985, s) * smoothstep(0.5, 0.0, length(fract(sp)-0.5)) * tw; c += vec3(st) * stars * smoothstep(0.05, 0.3, y); }
        if (clouds > 0. && y > 0.) { vec2 cp = d.xz / (y + 0.15) * 1.6 + vec2(time*0.01, 0.); float cl = smoothstep(0.45, 0.8, fb(cp));
          c = mix(c, cloudCol * (0.75 + 0.35*fb(cp*2.)), cl * clouds * smoothstep(0.0, 0.25, y)); }
        gl_FragColor = vec4(c, 1.); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), m);
  s.userData.u = u; s.renderOrder = -10; s.frustumCulled = false;
  return s;
}

export function moon(pos = [-150, 220, -500], r = 22) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ color: 0xf4f0e0, fog: false, toneMapped: false })));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite(), color: 0x8aa4d8, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
  halo.scale.setScalar(r * 9); g.add(halo);
  g.position.set(...pos);
  return g;
}

// Deterministic particle system: positions computed from (seed, t) in a shader-free way.
// spec: {count, box:[x,y,z], center, size, color, opacity, mode:'drift'|'rise'|'ember'|'fall'|'firefly', speed, additive}
export function particles(spec) {
  const n = spec.count;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const r = rng(spec.seed ?? 11);
  const seeds = Array.from({ length: n }, () => [r(), r(), r(), r(), r()]);
  const c = new THREE.Color(spec.color ?? 0xffffff);
  const m = new THREE.PointsMaterial({ size: spec.size ?? 0.05, map: softSprite(), transparent: true, opacity: spec.opacity ?? 0.8, depthWrite: false, vertexColors: true,
    blending: spec.additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true, fog: spec.fog ?? true });
  const pts = new THREE.Points(geo, m);
  pts.frustumCulled = false;
  const [bx, by, bz] = spec.box ?? [10, 5, 10];
  const ctr = spec.center ?? [0, by / 2, 0];
  pts.userData.update = (t) => {
    const sp = spec.speed ?? 1;
    for (let i = 0; i < n; i++) {
      const [a, b, cc, d, e] = seeds[i];
      let x, y, z, k = 1;
      if (spec.mode === 'rise' || spec.mode === 'ember') {
        const life = (t * sp * (0.3 + d * 0.4) + a) % 1;
        x = (b - 0.5) * bx + Math.sin(t * 2 + e * 20) * 0.15 * (1 + life * 2);
        z = (cc - 0.5) * bz + Math.cos(t * 1.7 + e * 30) * 0.15 * (1 + life * 2);
        y = life * by;
        k = spec.mode === 'ember' ? (1 - life) * (0.6 + 0.4 * Math.sin(t * 20 + e * 50)) : Math.sin(life * Math.PI);
      } else if (spec.mode === 'fall') {
        const life = (t * sp * (0.4 + d * 0.3) + a) % 1;
        x = (b - 0.5) * bx + Math.sin(t + e * 10) * 0.3; z = (cc - 0.5) * bz; y = (1 - life) * by; k = 1;
      } else if (spec.mode === 'firefly') {
        x = (b - 0.5) * bx + Math.sin(t * 0.5 * sp + e * 30) * 0.8; y = (cc) * by + Math.sin(t * 0.7 * sp + a * 30) * 0.4; z = (d - 0.5) * bz + Math.cos(t * 0.4 * sp + b * 30) * 0.8;
        k = Math.max(0, Math.sin(t * 1.5 + e * 40)) ;
      } else {
        x = (b - 0.5) * bx + Math.sin(t * 0.13 * sp + e * 30) * 0.6;
        y = cc * by + Math.sin(t * 0.17 * sp + a * 30) * 0.3;
        z = (d - 0.5) * bz + Math.cos(t * 0.11 * sp + b * 30) * 0.6;
        k = 0.5 + 0.5 * Math.sin(t * 0.8 + e * 20);
      }
      pos[i * 3] = x + ctr[0]; pos[i * 3 + 1] = y + ctr[1] - (spec.mode === 'rise' || spec.mode === 'ember' || spec.mode === 'fall' ? by / 2 * 0 : by / 2) ; pos[i * 3 + 2] = z + ctr[2];
      col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  pts.userData.update(0);
  return pts;
}

// Smoke column from a point: sprites rising, growing, fading.
export function smoke(origin, o = {}) {
  const g = new THREE.Group();
  const n = o.count ?? 14;
  const sprites = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffSprite(), color: o.color ?? 0x9a9aa0, transparent: true, opacity: 0, depthWrite: false }));
    g.add(s); sprites.push(s);
  }
  g.position.copy(origin);
  const r = rng(o.seed ?? 5);
  const ph = sprites.map(() => [r(), r()]);
  g.userData.update = (t) => {
    sprites.forEach((s, i) => {
      const life = (t * (o.speed ?? 0.12) + i / n + ph[i][0] * 0.05) % 1;
      const h = life * (o.height ?? 6);
      s.position.set(Math.sin(life * 3 + ph[i][1] * 6) * 0.3 + life * (o.wind ?? 1.5), h, Math.cos(life * 2 + ph[i][1] * 6) * 0.2);
      const sc = (o.size ?? 0.8) * (0.5 + life * 2.2);
      s.scale.set(sc, sc, 1);
      s.material.opacity = Math.sin(life * Math.PI) * (o.opacity ?? 0.35);
      s.material.rotation = life * 2 + i;
    });
  };
  return g;
}

// Fire: layered emissive flame sprites + flickering point light.
export function fire(o = {}) {
  const g = new THREE.Group();
  const flames = [];
  const n = o.count ?? 10, w = o.width ?? 1;
  const r = rng(o.seed ?? 9);
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite(), color: new THREE.Color().setHSL(0.06 + r() * 0.05, 1, 0.55), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    s.userData.p = [r(), r(), r()];
    g.add(s); flames.push(s);
  }
  // solid flame cores for silhouette
  const coreM = glowMat(0xff7a20, 1.6);
  const cores = [];
  for (let i = 0; i < (o.cores ?? 5); i++) { const c = mesh(G('cone', 0.08 * w, 0.42 * w, 8), coreM, (r() - 0.5) * w * 0.8, 0.3 * w, (r() - 0.5) * w * 0.3, { cast: false }); c.userData.p = r(); g.add(c); cores.push(c); }
  let light = null;
  if (o.light !== false) { light = new THREE.PointLight(0xff8a3a, o.intensity ?? 30, o.distance ?? 12, 1.6); light.position.y = 0.6 * w; light.castShadow = !!o.shadow; if (light.castShadow) { light.shadow.mapSize.set(512, 512); light.shadow.bias = -0.003; light.shadow.normalBias = 0.04; } g.add(light); }
  const embers = particles({ count: o.embers ?? 40, box: [w, 2.5 * w, w * 0.5], center: [0, 0.2, 0], mode: 'ember', color: 0xffa040, size: 0.04 * w, speed: 1.2, additive: true, seed: o.seed ?? 3 });
  g.add(embers);
  g.userData.update = (t) => {
    flames.forEach((s, i) => {
      const [a, b, c] = s.userData.p;
      const life = (t * (1.2 + a) + b) % 1;
      s.position.set((a - 0.5) * w * 0.8 + Math.sin(t * 7 + c * 9) * 0.05 * w, life * 0.9 * w, (c - 0.5) * w * 0.3);
      const sc = (0.55 - life * 0.4) * w * (0.8 + a * 0.6);
      s.scale.set(sc, sc * 1.3, 1);
      s.material.opacity = (1 - life) * 0.42;
    });
    cores.forEach((c, i) => { const f = 0.8 + 0.3 * Math.sin(t * 11 + c.userData.p * 20) + 0.15 * noise1(t * 6 + i); c.scale.set(1, f, 1); c.position.y = 0.3 * w * f; });
    if (light) light.intensity = (o.intensity ?? 30) * (0.85 + 0.15 * fbm1(t * 5));
    embers.userData.update(t);
  };
  g.userData.light = light;
  return g;
}

// Low lying fog banks (big soft billboards).
export function fogBank(o = {}) {
  const g = new THREE.Group();
  const r = rng(o.seed ?? 21);
  const n = o.count ?? 30;
  const items = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffSprite(), color: o.color ?? 0xb8c4d0, transparent: true, opacity: (o.opacity ?? 0.25) * (0.6 + r() * 0.4), depthWrite: false }));
    const sc = (o.size ?? 8) * (0.7 + r() * 0.6);
    s.scale.set(sc * 1.8, sc * 0.6, 1);
    s.userData.base = [(r() - 0.5) * (o.box?.[0] ?? 60), (o.y ?? 0.8) + r() * (o.box?.[1] ?? 1.5), (r() - 0.5) * (o.box?.[2] ?? 60)];
    s.userData.ph = r();
    g.add(s); items.push(s);
  }
  g.userData.update = (t) => items.forEach((s) => { const [x, y, z] = s.userData.base; s.position.set(x + Math.sin(t * 0.05 + s.userData.ph * 6) * 3 + t * (o.drift ?? 0.2), y, z); s.material.rotation = s.userData.ph * 6 + t * 0.01; });
  return g;
}

// Animated water surface.
export function water(w, d, o = {}) {
  const t = tex('water', o.rep ?? w / 6, o.rep2 ?? d / 6);
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? 0x2a5058, roughness: 0.06, metalness: 0.25, normalMap: t.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), transparent: true, opacity: o.opacity ?? 0.88 });
  const t2 = t.normalMap.clone(); t2.needsUpdate = true;
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
  me.rotation.x = -Math.PI / 2; me.receiveShadow = true;
  me.userData.update = (time) => { m.normalMap.offset.set(time * 0.02, time * 0.013); };
  return me;
}

// Light shafts (god rays) as additive tapered cylinders.
export function lightShafts(n = 6, o = {}) {
  const g = new THREE.Group(); const r = rng(o.seed ?? 4);
  const mat = new THREE.MeshBasicMaterial({ color: o.color ?? 0xbfe8ff, transparent: true, opacity: o.opacity ?? 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const items = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15 + r() * 0.2, 0.6 + r() * 0.8, o.len ?? 8, 12, 1, true), mat);
    m.position.set((r() - 0.5) * (o.spread ?? 8), 0, (r() - 0.5) * (o.spread ?? 8)); m.rotation.z = (r() - 0.5) * 0.3; m.rotation.x = (r() - 0.5) * 0.2;
    m.userData.ph = r(); g.add(m); items.push(m);
  }
  g.userData.update = (t) => items.forEach((m) => { m.scale.x = m.scale.z = 0.8 + 0.3 * Math.sin(t * 0.5 + m.userData.ph * 10); });
  return g;
}

// Floating "Z" letters for sleepers.
export function zzz(color = 0xffffff) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.font = 'bold 110px "Bebas Neue", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 10; x.strokeStyle = '#1a2440'; x.strokeText('Z', 64, 70); x.fillStyle = '#ffffff'; x.fillText('Z', 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const items = [];
  for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, depthWrite: false })); g.add(s); items.push(s); }
  g.userData.update = (time) => items.forEach((s, i) => { const l = (time * 0.35 + i / 3) % 1; s.position.set(Math.sin(l * 6 + i) * 0.15 + l * 0.3, l * 0.9, 0); const sc = 0.12 + l * 0.18; s.scale.set(sc, sc, 1); s.material.opacity = Math.sin(l * Math.PI); });
  return g;
}

// Generic text sprite in the world (for "?" or "!" pops).
export function textSprite(str, { color = '#ffffff', stroke = '#1a1a1a', font = 'Bebas Neue', size = 120, w = 256 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = 160; const x = c.getContext('2d');
  x.font = `${size}px "${font}", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = stroke; x.lineJoin = 'round'; x.strokeText(str, w / 2, 86); x.fillStyle = color; x.fillText(str, w / 2, 86);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(w / 160, 1, 1); s.renderOrder = 50;
  return s;
}
