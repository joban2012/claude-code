// Engine: renderer, post-processing, HUD, scene dispatch. Exposes window.renderFrame(t).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { VIDEO, SCENES, TITLES, COUNTER, FINAL_TEXT, STYLE } from '../config.js';
import { buildTextures } from './textures.js';
import { clamp, ss, ease, inv } from './util.js';
import * as S from './scenes.js';

const qs = new URLSearchParams(location.search);
const W = +(qs.get('w') || VIDEO.width), H = Math.round(W * 9 / 16);

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.domElement.style.width = '100%';
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// Environment map for reflections on metal and gold.
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

// ---------- Post ----------
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, time: { value: 0 }, fade: { value: 0 }, vignette: { value: 0.35 }, grain: { value: 0.04 },
    sat: { value: 1.05 }, contrast: { value: 1.05 }, tint: { value: new THREE.Vector3(1, 1, 1) }, lift: { value: new THREE.Vector3(0, 0, 0) },
    aberr: { value: 0.0012 }, aspect: { value: W / H }, flash: { value: 0 }, letterbox: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time,fade,vignette,grain,sat,contrast,aberr,aspect,flash,letterbox; uniform vec3 tint,lift; varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){ vec2 d = vUv-0.5; float r = length(d*vec2(aspect,1.));
      vec3 c; c.r = texture2D(tDiffuse, vUv - d*aberr*r).r; c.g = texture2D(tDiffuse, vUv).g; c.b = texture2D(tDiffuse, vUv + d*aberr*r).b;
      c = c*tint + lift*(1.-c);
      float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(vec3(l), c, sat);
      c = (c-0.5)*contrast+0.5;
      c *= 1. - vignette*smoothstep(0.35, 1.15, r);
      c += (h(vUv*vec2(1920.,1080.)+fract(time*7.13))-0.5)*grain;
      c = mix(c, vec3(1.), flash);
      c *= 1.-fade;
      float lb = step(vUv.y, letterbox) + step(1.-letterbox, vUv.y); c = mix(c, vec3(0.), lb);
      gl_FragColor = vec4(clamp(c,0.,1.), 1.); }`,
};

const composer = new EffectComposer(renderer);
composer.setPixelRatio(1); composer.setSize(W, H);
const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.5, 0.5, 0.85);
const output = new OutputPass();
const grade = new ShaderPass(GradeShader);
composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(output); composer.addPass(grade);

// ---------- HUD (orthographic overlay in 1920x1080 units) ----------
const hud = new THREE.Scene();
const hudCam = new THREE.OrthographicCamera(-960, 960, 540, -540, -10, 10);
const DPR = W / 1920;
function canvasPlane(w, h, draw) {
  const c = document.createElement('canvas'); c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR);
  const x = c.getContext('2d'); x.scale(DPR, DPR); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  m.userData.redraw = (fn) => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.scale(DPR, DPR); fn(x, w, h); t.needsUpdate = true; };
  hud.add(m); return m;
}

function titleCard(tc) {
  const g = new THREE.Group(); hud.add(g);
  const num = canvasPlane(300, 300, (x) => {
    x.font = `260px "${STYLE.numberFont}"`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 24; x.lineWidth = 10; x.strokeStyle = 'rgba(20,14,8,0.9)';
    x.strokeText('#' + tc.n, 150, 160);
    const gr = x.createLinearGradient(0, 40, 0, 280); gr.addColorStop(0, '#fff2c0'); gr.addColorStop(0.5, STYLE.gold); gr.addColorStop(1, '#a87a2a');
    x.fillStyle = gr; x.fillText('#' + tc.n, 150, 160);
  });
  const ttl = canvasPlane(1100, 200, (x) => {
    x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,0,0,0.75)'; x.shadowBlur = 18;
    x.font = `900 ${tc.title.length > 16 ? 70 : 84}px "${STYLE.titleFont}"`; x.fillStyle = '#fbf3de'; x.fillText(tc.title, 10, 70);
    x.shadowBlur = 0; x.fillStyle = STYLE.gold; x.fillRect(12, 128, 120, 4);
    x.font = `700 34px "${STYLE.titleFont}"`; x.fillStyle = '#e9d9b0'; x.shadowBlur = 10; x.fillText(tc.sub, 150, 132);
  });
  num.position.set(-700, 40, 0); ttl.position.set(-0, 40, 0);
  g.add(num, ttl);
  g.userData.update = (t) => {
    const a = ss(tc.start, tc.start + 0.6, t) * (1 - ss(tc.end - 0.6, tc.end, t));
    g.visible = a > 0.001;
    if (!g.visible) return;
    const k = ease.outBack(clamp((t - tc.start) / 0.7));
    num.scale.setScalar(0.6 + 0.4 * k); num.material.opacity = a; num.rotation.z = (1 - k) * -0.3;
    const k2 = ease.out(clamp((t - tc.start - 0.25) / 0.8));
    ttl.position.x = -30 + (1 - k2) * -80 + (1 - a) * 0; ttl.material.opacity = a * clamp((t - tc.start - 0.2) / 0.5);
    num.position.x = -700 + (1 - a) * -60;
  };
  return g;
}
let titleCards = [];

// Year counter (top-right)
const yearChip = canvasPlane(420, 170, () => {});
yearChip.position.set(720, 420, 0);
let lastYear = null;
function yearAt(t) {
  const k = COUNTER.keys;
  if (t <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) {
    const [t0, v0] = k[i], [t1, v1] = k[i + 1];
    if (t >= t0 && t < t1) return v0 === v1 ? v0 : Math.round(v0 + (v1 - v0) * ease.inOut(clamp((t - t0) / (t1 - t0))));
  }
  return k[k.length - 1][1];
}
function drawYear(y, label) {
  yearChip.userData.redraw((x, w, h) => {
    x.fillStyle = 'rgba(14,10,6,0.55)'; const r = 18;
    x.beginPath(); x.roundRect(20, 20, w - 40, h - 40, r); x.fill();
    x.strokeStyle = 'rgba(232,192,102,0.85)'; x.lineWidth = 2.5; x.stroke();
    x.textBaseline = 'middle';
    x.font = `700 24px "${STYLE.titleFont}"`; x.fillStyle = '#e8c066'; x.textAlign = 'left'; x.fillText(label, 48, h / 2);
    x.font = `104px "${STYLE.numberFont}"`; x.fillStyle = '#fbf3de'; x.textAlign = 'right';
    x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 10;
    // fixed-width digits
    const s = String(y).padStart(4, '0'); const cw = 50;
    for (let i = 0; i < 4; i++) { x.textAlign = 'center'; x.fillText(s[i], w - 70 - (3 - i) * cw - cw / 2 + 25, h / 2 + 6); }
  });
}

// Final card
let finalCard;
function makeFinal() { finalCard = canvasPlane(1920, 300, (x, w, h) => {
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `900 92px "${STYLE.titleFont}"`;
  const gr = x.createLinearGradient(0, 80, 0, 220); gr.addColorStop(0, '#fff4cf'); gr.addColorStop(1, '#d9a64a');
  x.shadowColor = 'rgba(232,192,102,0.5)'; x.shadowBlur = 40; x.fillStyle = gr; x.fillText(FINAL_TEXT.text, w / 2, h / 2);
  x.shadowBlur = 0; x.fillStyle = 'rgba(232,192,102,0.8)'; x.fillRect(w / 2 - 160, h / 2 + 72, 320, 3);
}); }

// ---------- Scenes ----------
const built = new Map();
function getScene(i) {
  if (!built.has(i)) {
    const sc = SCENES[i];
    const fn = S[sc.id] ?? S.placeholder;
    const s = fn({ envTex, W, H, sc });
    built.set(i, s);
  }
  return built.get(i);
}

function activeIndex(t) { for (let i = 0; i < SCENES.length; i++) if (t >= SCENES[i].start && t < SCENES[i].end) return i; return SCENES.length - 1; }

const defaultPost = { bloom: 0.5, radius: 0.5, threshold: 0.85, vignette: 0.35, grain: 0.035, sat: 1.05, contrast: 1.05, tint: [1, 1, 1], lift: [0, 0, 0], exposure: 1, letterbox: 0 };

window.renderFrame = (t) => {
  const i = activeIndex(t), sc = SCENES[i], s = getScene(i);
  const lt = t - sc.start;
  let r = s.update(lt, t) || {};
  let p = { ...defaultPost, ...s.post, ...(r.post || {}) };
  if (r.delegate) {
    const j = SCENES.findIndex((x) => x.id === r.delegate.id), s2 = getScene(j);
    const r2 = s2.update(r.delegate.lt, SCENES[j].start + r.delegate.lt) || {};
    p = { ...defaultPost, ...s2.post, ...(r2.post || {}), ...(r.post || {}) };
    r = { ...r, scene: r2.scene ?? s2.scene, camera: r2.camera ?? s2.camera, hideHud: r.hideHud };
  }
  renderPass.scene = r.scene ?? s.scene; renderPass.camera = r.camera ?? s.camera;
  bloom.strength = p.bloom; bloom.radius = p.radius; bloom.threshold = p.threshold;
  renderer.toneMappingExposure = p.exposure;
  const u = grade.uniforms;
  u.time.value = t; u.vignette.value = p.vignette; u.grain.value = p.grain; u.sat.value = p.sat; u.contrast.value = p.contrast;
  u.tint.value.set(...p.tint); u.lift.value.set(...p.lift); u.letterbox.value = p.letterbox; u.flash.value = r.flash ?? 0;
  // Scene-boundary dips to black, plus any fade the scene asks for.
  let fade = 0;
  if (i > 0) fade = Math.max(fade, 1 - ss(sc.start, sc.start + 0.45, t));
  else fade = Math.max(fade, 1 - ss(0, 1.2, t));
  if (i < SCENES.length - 1) fade = Math.max(fade, ss(sc.end - 0.45, sc.end, t));
  fade = Math.max(fade, r.fade ?? 0);
  u.fade.value = fade;

  composer.render();

  // HUD
  titleCards.forEach((c) => c.userData.update(t));
  const showYear = t >= COUNTER.show[0] && t < COUNTER.show[1] && !r.hideHud;
  const ya = ss(COUNTER.show[0], COUNTER.show[0] + 0.8, t) * (1 - ss(COUNTER.show[1] - 1.0, COUNTER.show[1], t)) * (1 - fade * 0.6);
  yearChip.visible = showYear && ya > 0.01;
  if (yearChip.visible) {
    const y = yearAt(t);
    if (y !== lastYear) { drawYear(y, COUNTER.label); lastYear = y; }
    yearChip.material.opacity = ya;
    const ticking = COUNTER.keys.some(([kt], idx) => idx < COUNTER.keys.length - 1 && COUNTER.keys[idx][1] !== COUNTER.keys[idx + 1][1] && t >= kt && t < COUNTER.keys[idx + 1][0]);
    yearChip.scale.setScalar(ticking ? 1.06 : 1);
  }
  const fa = ss(FINAL_TEXT.start + 0.3, FINAL_TEXT.start + 1.3, t);
  finalCard.visible = fa > 0.001; finalCard.material.opacity = fa; finalCard.scale.setScalar(0.96 + 0.04 * ease.out(fa));
  renderer.autoClear = false; renderer.clearDepth(); renderer.render(hud, hudCam); renderer.autoClear = true;
};

window.grabFrame = (q = 0.94) => renderer.domElement.toDataURL('image/jpeg', q);

// Startup: fonts then textures.
(async () => {
  const fonts = [
    new FontFace('Cinzel', 'url(/node_modules/@fontsource/cinzel/files/cinzel-latin-700-normal.woff2)', { weight: '700' }),
    new FontFace('Cinzel', 'url(/node_modules/@fontsource/cinzel/files/cinzel-latin-900-normal.woff2)', { weight: '900' }),
    new FontFace('Bebas Neue', 'url(/node_modules/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2)'),
  ];
  for (const f of fonts) { await f.load(); document.fonts.add(f); }
  // Redraw HUD canvases now that fonts are present.
  buildTextures();
  await S.preload();
  titleCards = TITLES.map(titleCard); makeFinal();
  window.ready = true;
  if (qs.get('play')) { const t0 = performance.now(), st = +qs.get('play'); const loop = () => { window.renderFrame(st + (performance.now() - t0) / 1000); requestAnimationFrame(loop); }; loop(); }
  else if (qs.get('t')) window.renderFrame(+qs.get('t'));
})();
