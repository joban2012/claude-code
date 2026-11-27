// Offline synthesizer: builds the music bed and sound effects from config.js.
// Output: out/audio.wav (mix), out/music.wav and out/sfx.wav (stems for editing with the voice-over).
// All original material, generated procedurally. No samples.
import fs from 'fs';
import path from 'path';
import { VIDEO, MUSIC, SFX } from '../config.js';

const SR = 48000;
const N = Math.ceil(VIDEO.total * SR) + SR;
const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const musL = new Float32Array(N), musR = new Float32Array(N), sfxL = new Float32Array(N), sfxR = new Float32Array(N);

// ---------- utils ----------
let seed = 12345;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const nz = () => rnd() * 2 - 1;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function add(L, R, t, buf, gain = 1, pan = 0) {
  const s0 = Math.floor(t * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < buf.length; i++) { const k = s0 + i; if (k < 0 || k >= N) continue; L[k] += buf[i] * gl; R[k] += buf[i] * gr; }
}
function addStereo(L, R, t, bl, br, gain = 1) {
  const s0 = Math.floor(t * SR);
  for (let i = 0; i < bl.length; i++) { const k = s0 + i; if (k < 0 || k >= N) continue; L[k] += bl[i] * gain; R[k] += br[i] * gain; }
}
// one-pole + biquad filters
function biquad(buf, type, f, q = 0.707) {
  const w = 2 * Math.PI * f / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < buf.length; i++) { const x = buf[i]; const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; buf[i] = y; }
  return buf;
}
// time-varying lowpass (cutoff per sample via function)
function sweepLP(buf, fn, q = 0.9) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const f = clamp(fn(i / SR), 30, SR * 0.45), w = 2 * Math.PI * f / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q);
    const b0 = (1 - c) / 2, b1 = 1 - c, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    const x = buf[i], y = (b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; buf[i] = y;
  }
  return buf;
}
function sweepBP(buf, fn, q = 4) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const f = clamp(fn(i / SR), 30, SR * 0.45), w = 2 * Math.PI * f / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q);
    const b0 = al, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    const x = buf[i], y = (b0 * x - b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; buf[i] = y;
  }
  return buf;
}
const env = (t, a, d, sus, rel, dur) => (t < a ? t / a : t < a + d ? 1 - (1 - sus) * ((t - a) / d) : t < dur ? sus : Math.max(0, sus * (1 - (t - dur) / rel)));
const make = (sec) => new Float32Array(Math.max(1, Math.floor(sec * SR)));
const saw = (ph) => 2 * (ph - Math.floor(ph + 0.5));
const tri = (ph) => 4 * Math.abs(ph - Math.floor(ph + 0.5)) - 1;
const sq = (ph) => (ph - Math.floor(ph) < 0.5 ? 1 : -1);

// ---------- instruments (return mono buffers) ----------
function strings(f, dur, vel = 0.3, bright = 2400, att = 0.35) {
  const b = make(dur + 0.8);
  const det = [-0.12, -0.05, 0, 0.06, 0.13].map((c) => Math.pow(2, c / 12));
  const ph = det.map(() => rnd());
  for (let i = 0; i < b.length; i++) {
    const t = i / SR, vib = 1 + 0.004 * Math.sin(2 * Math.PI * 5.2 * t) * clamp(t / 0.6, 0, 1);
    let s = 0; for (let k = 0; k < det.length; k++) { ph[k] += f * det[k] * vib / SR; s += saw(ph[k]); }
    b[i] = s / det.length * env(t, att, 0.2, 0.85, 0.7, dur) * vel;
  }
  return biquad(biquad(b, 'lp', bright, 0.6), 'hp', 80);
}
function pad(f, dur, vel = 0.25, cut = 1200) {
  const b = make(dur + 1.2); let p1 = rnd(), p2 = rnd(), p3 = rnd();
  for (let i = 0; i < b.length; i++) { const t = i / SR; p1 += f / SR; p2 += f * 1.004 / SR; p3 += f * 0.5 / SR; b[i] = (saw(p1) + saw(p2) + 0.6 * tri(p3)) / 2.6 * env(t, 0.9, 0.3, 0.9, 1.1, dur) * vel; }
  return biquad(b, 'lp', cut, 0.5);
}
function pluck(f, dur = 1.2, vel = 0.35, bright = 0.5) {
  const b = make(dur); const L = Math.max(2, Math.round(SR / f)); const d = new Float32Array(L);
  for (let i = 0; i < L; i++) d[i] = nz();
  let idx = 0;
  for (let i = 0; i < b.length; i++) { const a = d[idx], c = d[(idx + 1) % L]; const v = (a * (1 - bright * 0.5) + c * bright * 0.5) * 0.996; d[idx] = v; b[i] = a * vel; idx = (idx + 1) % L; }
  for (let i = 0; i < b.length; i++) b[i] *= Math.min(1, (b.length - i) / (0.05 * SR));
  return biquad(b, 'hp', 60);
}
function bell(f, dur = 2.5, vel = 0.2, ratio = 3.5, idx = 2.2) {
  const b = make(dur);
  for (let i = 0; i < b.length; i++) { const t = i / SR, e = Math.exp(-t * 2.2); b[i] = Math.sin(2 * Math.PI * f * t + idx * e * Math.sin(2 * Math.PI * f * ratio * t)) * e * vel * Math.min(1, t * 400); }
  return b;
}
function brass(f, dur, vel = 0.3) {
  const b = make(dur + 0.4); let p = rnd(), p2 = rnd();
  for (let i = 0; i < b.length; i++) { const t = i / SR; p += f * (1 + 0.003 * Math.sin(30 * t)) / SR; p2 += f * 1.005 / SR; b[i] = (saw(p) + saw(p2)) * 0.5 * env(t, 0.06, 0.15, 0.8, 0.25, dur) * vel; }
  return sweepLP(b, (t) => 600 + 3200 * Math.min(1, t / 0.12) * Math.exp(-t * 1.5) + 900, 0.8);
}
function flute(f, dur, vel = 0.22) {
  const b = make(dur + 0.3); let p = rnd();
  for (let i = 0; i < b.length; i++) { const t = i / SR; p += f * (1 + 0.005 * Math.sin(2 * Math.PI * 5 * t) * clamp(t - 0.2, 0, 1)) / SR; b[i] = (Math.sin(2 * Math.PI * p) + 0.15 * Math.sin(4 * Math.PI * p) + nz() * 0.05) * env(t, 0.08, 0.1, 0.85, 0.2, dur) * vel; }
  return biquad(b, 'lp', 5000);
}
function reed(f, dur, vel = 0.2, cut = 1600) {
  const b = make(dur + 0.2); let p = rnd();
  for (let i = 0; i < b.length; i++) { const t = i / SR; p += f / SR; b[i] = (sq(p) * 0.6 + saw(p) * 0.4) * env(t, 0.03, 0.1, 0.7, 0.12, dur) * vel; }
  return biquad(b, 'lp', cut, 0.9);
}
function bass(f, dur, vel = 0.4) {
  const b = make(dur + 0.2); let p = rnd();
  for (let i = 0; i < b.length; i++) { const t = i / SR; p += f / SR; b[i] = (Math.sin(2 * Math.PI * p) + 0.3 * saw(p)) * env(t, 0.01, 0.15, 0.6, 0.15, dur) * vel; }
  return biquad(b, 'lp', 900);
}
function timp(f = 55, vel = 0.6, dur = 2.2) {
  const b = make(dur);
  for (let i = 0; i < b.length; i++) { const t = i / SR; const ff = f * (1 + 0.5 * Math.exp(-t * 30)); b[i] = (Math.sin(2 * Math.PI * ff * t) + 0.4 * Math.sin(2 * Math.PI * ff * 1.5 * t) * Math.exp(-t * 3)) * Math.exp(-t * 2.2) * vel + nz() * Math.exp(-t * 40) * vel * 0.3; }
  return biquad(b, 'lp', 1500);
}
function tick(vel = 0.1, f = 7000) { const b = make(0.05); for (let i = 0; i < b.length; i++) b[i] = nz() * Math.exp(-i / SR * 120) * vel; return biquad(b, 'hp', f); }

// ---------- reverb (simple stereo Schroeder) ----------
function reverb(L, R, mix = 0.25, size = 1) {
  const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => Math.round(d * size * SR / 44100));
  const aps = [225, 556, 441].map((d) => Math.round(d * SR / 44100));
  const run = (inp, off) => {
    const out = new Float32Array(inp.length);
    for (const d0 of combs) { const d = d0 + off; const buf = new Float32Array(d); let k = 0, lp = 0; for (let i = 0; i < inp.length; i++) { const y = buf[k]; lp = y * 0.75 + lp * 0.25; buf[k] = inp[i] + lp * 0.8; out[i] += y; k = (k + 1) % d; } }
    for (const d of aps) { const buf = new Float32Array(d); let k = 0; for (let i = 0; i < out.length; i++) { const y = buf[k]; const x = out[i] + y * -0.5; buf[k] = x; out[i] = y + x * 0.5; k = (k + 1) % d; } }
    return out;
  };
  const wl = run(L, 0), wr = run(R, 23);
  for (let i = 0; i < L.length; i++) { L[i] = L[i] * (1 - mix * 0.4) + wl[i] * mix * 0.12; R[i] = R[i] * (1 - mix * 0.4) + wr[i] * mix * 0.12; }
}

// ---------- music ----------
const KEYS = { C: 60, D: 62, Eb: 63, E: 64, F: 65, G: 67, A: 69, Bb: 70 };
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
function chord(root, scale, deg) { return [0, 2, 4].map((k) => root + scale[(deg + k) % 7] + 12 * Math.floor((deg + k) / 7)); }

function renderCue(cue) {
  const len = cue.end - cue.start + 1.5;
  const L = make(len), R = make(len);
  const beat = 60 / cue.bpm, bar = beat * 4;
  const root = KEYS[cue.key];
  const put = (t, buf, g, pan = 0) => { const s0 = Math.floor(t * SR), gl = g * Math.cos((pan + 1) * Math.PI / 4), gr = g * Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < buf.length; i++) { const k = s0 + i; if (k >= L.length) break; L[k] += buf[i] * gl; R[k] += buf[i] * gr; } };
  const minor = ['dark', 'sneaky', 'suspense'].includes(cue.mood);
  const sc = minor ? MIN : MAJ;
  const prog = {
    whimsy: [0, 5, 3, 4], epic: [5, 3, 0, 4], dark: [0, 5, 3, 4], sneaky: [0, 3, 0, 4], pastoral: [0, 3, 4, 0], suspense: [0, 0, 5, 4],
    regal: [0, 4, 5, 3, 0, 3, 4, 0], bouncy: [0, 4, 4, 0, 3, 0, 4, 0], musichall: [0, 5, 1, 4], peaceful: [0, 5, 3, 4], finale: [0, 5, 3, 4],
  }[cue.mood];
  seed = 1000 + root * 7 + cue.bpm;
  const bars = Math.ceil(len / bar);
  // melody motif (shared contour, varies per mood)
  const motif = [0, 2, 4, 2, 5, 4, 2, 1];
  for (let b = 0; b < bars; b++) {
    const t0 = b * bar, deg = prog[b % prog.length];
    const ch = chord(root, sc, deg);
    switch (cue.mood) {
      case 'whimsy': case 'finale': {
        for (const n of ch) put(t0, strings(mtof(n - 12), bar, 0.09, 2200), 1, (n % 3 - 1) * 0.3);
        put(t0, bass(mtof(ch[0] - 24), bar * 0.9, 0.22), 1);
        for (let k = 0; k < 8; k++) put(t0 + k * beat / 2, pluck(mtof(ch[k % 3] + (k > 3 ? 12 : 0)), 0.6, 0.16, 0.6), 1, k % 2 ? 0.35 : -0.35);
        if (b % 2 === 1 || cue.mood === 'finale') for (let k = 0; k < 4; k++) put(t0 + k * beat, bell(mtof(root + 12 + sc[(motif[(b * 4 + k) % 8] + deg) % 7]), 1.6, 0.07), 1, 0.2);
        if (cue.mood === 'finale') { put(t0, brass(mtof(ch[0]), bar * 0.95, 0.06), 1, -0.2); put(t0, brass(mtof(ch[2]), bar * 0.95, 0.05), 1, 0.2); }
        break;
      }
      case 'epic': {
        for (const n of ch) { put(t0, strings(mtof(n - 12), bar, 0.13, 1800, 0.15), 1); put(t0, brass(mtof(n), bar * 0.9, 0.08), 1, (n % 3 - 1) * 0.4); }
        put(t0, bass(mtof(ch[0] - 24), bar, 0.35), 1);
        for (let k = 0; k < 4; k++) put(t0 + k * beat, timp(mtof(ch[0] - 24), k === 0 ? 0.55 : 0.3), 1);
        break;
      }
      case 'dark': {
        put(t0, pad(mtof(ch[0] - 24), bar, 0.16, 500), 1); put(t0, pad(mtof(ch[2] - 12), bar, 0.07, 700), 1, 0.3);
        if (b % 2 === 0) put(t0 + beat, pluck(mtof(ch[0] - 12), 2.5, 0.18, 0.2), 1, -0.3);
        if (b % 4 === 3) put(t0 + beat * 2, bell(mtof(ch[1] + 12), 3, 0.05, 2.0, 1.4), 1, 0.4);
        put(t0, strings(mtof(ch[0] - 12), bar, 0.04, 900, 1.2), 1);
        break;
      }
      case 'sneaky': {
        const walkN = [ch[0], ch[0] + 3, ch[1], ch[2] - 1];
        for (let k = 0; k < 4; k++) put(t0 + k * beat, pluck(mtof(walkN[k] - 24), 0.35, 0.32, 0.35), 1);
        for (let k = 0; k < 8; k++) put(t0 + k * beat / 2, tick(k % 2 ? 0.05 : 0.08), 1, 0.3);
        if (b % 2 === 1) for (let k = 0; k < 6; k++) { const n = root + 12 + sc[(motif[k] + deg + 7) % 7]; put(t0 + k * beat * 0.5 + beat, reed(mtof(n), beat * 0.35, 0.09, 2000), 1, -0.2); }
        if (b % 4 === 0) put(t0, strings(mtof(ch[0]), bar, 0.04, 1500, 0.05), 1);
        break;
      }
      case 'pastoral': {
        for (const n of ch) put(t0, strings(mtof(n - 12), bar, 0.07, 2000), 1);
        for (let k = 0; k < 8; k++) put(t0 + k * beat / 2, pluck(mtof(ch[[0, 1, 2, 1][k % 4]] + 12), 1.0, 0.1, 0.7), 1, 0.4);
        const mel = [4, 2, 0, 2, 4, 4, 4, -1];
        for (let k = 0; k < 4; k++) if (mel[(b * 4 + k) % 8] >= 0) put(t0 + k * beat, flute(mtof(root + 12 + sc[(mel[(b * 4 + k) % 8] + deg) % 7]), beat * 0.9, 0.07), 1, -0.2);
        put(t0, bass(mtof(ch[0] - 24), bar * 0.8, 0.18), 1);
        break;
      }
      case 'suspense': {
        put(t0, pad(mtof(root - 24), bar, 0.18, 400), 1);
        const trem = strings(mtof(ch[(b % 3)] - 12 + (b % 4 === 3 ? 1 : 0)), bar, 0.07, 1400);
        for (let i = 0; i < trem.length; i++) trem[i] *= 0.6 + 0.4 * Math.sin(2 * Math.PI * 9 * i / SR);
        put(t0, trem, 1, 0.3);
        for (let k = 0; k < 2; k++) { put(t0 + k * beat * 2, timp(45, 0.25, 0.6), 1); put(t0 + k * beat * 2 + 0.22, timp(45, 0.15, 0.5), 1); }
        break;
      }
      case 'regal': {
        for (const n of ch) put(t0, strings(mtof(n - 12), bar, 0.08, 2400), 1);
        for (let k = 0; k < 8; k++) put(t0 + k * beat / 2, pluck(mtof(ch[k % 3] + 12), 0.5, 0.13, 0.95), 1, 0.3);
        if (b % 2 === 0) { put(t0, brass(mtof(ch[0]), beat * 1.5, 0.08), 1, -0.3); put(t0, brass(mtof(ch[2]), beat * 1.5, 0.07), 1, -0.3); }
        put(t0, timp(mtof(root - 24), 0.25), 1);
        put(t0, bass(mtof(ch[0] - 24), bar * 0.9, 0.2), 1);
        break;
      }
      case 'bouncy': {
        for (let k = 0; k < 4; k++) {
          if (k % 2 === 0) put(t0 + k * beat, reed(mtof((k === 0 ? ch[0] : ch[2]) - 24), beat * 0.45, 0.22, 700), 1);
          else for (const n of ch) put(t0 + k * beat, pluck(mtof(n), 0.3, 0.09, 0.6), 1, 0.2);
        }
        for (let k = 0; k < 8; k++) { const n = root + 12 + sc[(motif[(k + b) % 8] + deg) % 7]; if (k % 3 !== 2) put(t0 + k * beat / 2, reed(mtof(n), beat * 0.4, 0.07, 2600), 1, -0.25); }
        break;
      }
      case 'musichall': {
        for (let k = 0; k < 4; k++) {
          if (k % 2 === 0) put(t0 + k * beat, pluck(mtof(ch[0] - 24 + (k ? 7 : 0)), 0.5, 0.3, 0.4), 1);
          else for (const n of ch) put(t0 + k * beat, pluck(mtof(n), 0.4, 0.12, 0.85), 1, 0.15);
        }
        for (let k = 0; k < 8; k++) { const n = root + 12 + sc[(motif[(k * 3 + b) % 8] + deg) % 7]; put(t0 + k * beat / 2, pluck(mtof(n), 0.35, 0.14, 0.95), 1, -0.2); }
        break;
      }
      case 'peaceful': {
        for (const n of ch) put(t0, strings(mtof(n - 12), bar, 0.09, 1800, 0.8), 1, (n % 3 - 1) * 0.3);
        put(t0, pad(mtof(ch[0] - 24), bar, 0.08, 600), 1);
        for (let k = 0; k < 3; k++) put(t0 + k * beat * 1.33, bell(mtof(root + 12 + sc[(motif[(b * 3 + k) % 8] + deg) % 7]), 2.8, 0.06, 4.0, 1.2), 1, 0.25);
        break;
      }
    }
  }
  // fades
  const fi = Math.floor(0.8 * SR), fo = Math.floor(1.5 * SR), tot = Math.floor((cue.end - cue.start) * SR);
  for (let i = 0; i < L.length; i++) { const g = Math.min(1, i / fi) * clamp((tot + fo * 0.5 - i) / fo, 0, 1); L[i] *= g; R[i] *= g; }
  // regal cue: silence the music for the record scratch (258.0 abs) briefly
  return { L, R };
}

console.log('music...');
for (const cue of MUSIC) {
  const { L, R } = renderCue(cue);
  // record-scratch cuts: music stops for a beat
  const cuts = [12.0, 167.0, 258.0].filter((c) => c >= cue.start && c < cue.end);
  for (const c of cuts) { const a = Math.floor((c - cue.start) * SR), b = a + Math.floor(1.6 * SR); for (let i = a; i < Math.min(b, L.length); i++) { const g = clamp((i - a - 1.2 * SR) / (0.4 * SR), 0, 1); L[i] *= g; R[i] *= g; } }
  addStereo(musL, musR, cue.start, L, R, cue.gain);
}
reverb(musL, musR, 0.6, 1.1);

// ---------- SFX ----------
function noiseBurst(dur, { lp = 8000, hp = 40, decay = 10, att = 0.002, vel = 0.5 } = {}) {
  const b = make(dur); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = nz() * Math.min(1, t / att) * Math.exp(-t * decay) * vel; }
  return biquad(biquad(b, 'lp', lp), 'hp', hp);
}
function tone(dur, f0, f1, { vel = 0.4, decay = 3, wave = 'sin', att = 0.005 } = {}) {
  const b = make(dur); let p = 0;
  for (let i = 0; i < b.length; i++) { const t = i / SR, u = t / dur; const f = f0 * Math.pow(f1 / f0, u); p += f / SR; const w = wave === 'sin' ? Math.sin(2 * Math.PI * p) : wave === 'saw' ? saw(p) : wave === 'tri' ? tri(p) : sq(p); b[i] = w * Math.min(1, t / att) * Math.exp(-t * decay) * vel; }
  return b;
}
function bed(dur, { lp = 2000, hp = 100, vel = 0.2, wobble = 0.3, rate = 0.2 } = {}) {
  const b = make(dur);
  for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = nz() * vel * (1 - wobble + wobble * (0.5 + 0.5 * Math.sin(2 * Math.PI * rate * t + Math.sin(t * 0.37) * 2))); }
  biquad(biquad(b, 'lp', lp), 'hp', hp);
  const f = Math.floor(0.6 * SR); for (let i = 0; i < f && i < b.length; i++) { b[i] *= i / f; b[b.length - 1 - i] *= i / f; }
  return b;
}
const S = {};
S.whoosh = (o) => { const b = make(0.9); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = nz() * Math.sin(Math.PI * clamp(t / 0.8, 0, 1)) ** 2 * 0.8; } return [sweepBP(b, (t) => 300 + 3000 * Math.sin(Math.PI * clamp(t / 0.8, 0, 1)), 1.2)]; };
S.whooshSoft = (o) => { const [b] = S.whoosh(o); return [biquad(b, 'lp', 1500)]; };
S.recordScratch = () => { const b = make(0.7); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; const sp = Math.sin(t * 28) * 0.8 + 0.3; p += sp * 0.02; b[i] = (nz() * 0.6 + Math.sin(p * 400) * 0.4) * Math.exp(-t * 2); } return [sweepBP(b, (t) => 1200 + 900 * Math.sin(t * 28), 2)]; };
S.impact = () => { const a = timp(40, 1.0, 3); const n = noiseBurst(2.5, { lp: 3000, decay: 3, vel: 0.6 }); for (let i = 0; i < n.length; i++) a[i] += n[i]; return [a]; };
S.impactSoft = () => { const [a] = S.impact(); return [biquad(a, 'lp', 900)]; };
S.hit = () => { const a = timp(70, 0.8, 1.5); const n = noiseBurst(0.6, { lp: 6000, decay: 8, vel: 0.5 }); for (let i = 0; i < n.length; i++) a[i] += n[i]; return [a]; };
S.titleHit = () => { const a = timp(55, 0.6, 1.8); const s = S.shimmer()[0]; for (let i = 0; i < Math.min(a.length, s.length); i++) a[i] += s[i] * 0.5; return [a]; };
S.titleHitSoft = () => { const s = S.shimmer()[0]; const b = bell(mtof(75), 3, 0.3, 2, 1); for (let i = 0; i < b.length; i++) s[i] = (s[i] || 0) * 0.6 + b[i]; return [s]; };
S.shimmer = () => { const b = make(3); [0, 4, 7, 12, 16, 19].forEach((n, k) => { const x = bell(mtof(84 + n), 2.5, 0.08, 3.5, 1.5); const o = Math.floor(k * 0.06 * SR); for (let i = 0; i < x.length && o + i < b.length; i++) b[o + i] += x[i]; }); return [b]; };
S.riser = () => { const b = make(1.8); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, u = t / 1.8; p += (100 + 900 * u * u) / SR; b[i] = (nz() * 0.5 * u + saw(p) * 0.3 * u) * u; } return [sweepLP(b, (t) => 300 + 6000 * (t / 1.8) ** 2)]; };
S.bell = () => [bell(mtof(62), 4, 0.5, 2.76, 2.5)];
S.doorCreak = () => { const b = make(1.1); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (180 + 120 * Math.sin(t * 6) + 60 * nz()) / SR; b[i] = saw(p) * Math.sin(Math.PI * t / 1.1) * 0.4; } return [sweepBP(b, (t) => 900 + 500 * Math.sin(t * 5), 3)]; };
S.steps = (o) => { const dur = o.dur ?? 3, b = make(dur); const rate = 0.45; for (let t = 0; t < dur - 0.2; t += rate + nz() * 0.03) { const x = o.surface === 'wood' ? noiseBurst(0.15, { lp: 900, decay: 30, vel: 0.9 }) : noiseBurst(0.12, { lp: 3500, hp: 300, decay: 45, vel: 0.7 }); const th = tone(0.12, o.surface === 'wood' ? 110 : 160, 60, { vel: 0.5, decay: 35 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i] + (th[i] || 0); } return [b]; };
S.ambMorning = (o) => { const b = bed(o.dur, { lp: 1200, hp: 150, vel: 0.08 }); for (let t = 0.5; t < o.dur - 0.5; t += 0.4 + rnd() * 1.2) { const f = 2500 + rnd() * 2500; const c = make(0.25); let p = 0; for (let i = 0; i < c.length; i++) { const tt = i / SR; p += (f + 900 * Math.sin(tt * 60)) / SR; c[i] = Math.sin(2 * Math.PI * p) * Math.sin(Math.PI * tt / 0.25) * 0.15; } const s0 = Math.floor(t * SR); for (let i = 0; i < c.length; i++) if (s0 + i < b.length) b[s0 + i] += c[i]; } return [b]; };
S.ambBirdsLight = (o) => S.ambMorning(o);
S.ambCountry = (o) => { const [b] = S.ambMorning(o); const w = bed(o.dur, { lp: 500, hp: 60, vel: 0.12, wobble: 0.6, rate: 0.1 }); for (let i = 0; i < b.length; i++) b[i] += w[i]; return [b]; };
S.ambCity = (o) => { const b = bed(o.dur, { lp: 900, hp: 80, vel: 0.14 }); const m = S.murmur({ dur: o.dur })[0]; for (let i = 0; i < b.length; i++) b[i] += m[i] * 0.5; return [b]; };
S.ambNight = (o) => { const b = bed(o.dur, { lp: 400, hp: 50, vel: 0.08, wobble: 0.5, rate: 0.07 }); for (let t = 0; t < o.dur; t += 0.06) { if (rnd() < 0.45) continue; const c = tone(0.03, 4400 + rnd() * 300, 4300, { vel: 0.04, decay: 60 }); const s0 = Math.floor(t * SR); for (let i = 0; i < c.length; i++) if (s0 + i < b.length) b[s0 + i] += c[i] * (0.5 + 0.5 * Math.sin(t * 0.8)); } return [b]; };
S.owl = () => { const b = make(1.6); [[0, 0.35], [0.5, 0.25], [0.8, 0.6]].forEach(([t0, d]) => { const x = tone(d, 420, 380, { vel: 0.35, decay: 1.5, att: 0.05 }); const s0 = Math.floor(t0 * SR); for (let i = 0; i < x.length; i++) b[s0 + i] += x[i] * Math.sin(Math.PI * i / x.length); }); return [biquad(b, 'lp', 1200)]; };
S.bubbleGloop = (o) => { const b = make(o.dur); for (let t = 0; t < o.dur - 0.3; t += 0.15 + rnd() * 0.4) { const x = tone(0.12, 120 + rnd() * 100, 400 + rnd() * 200, { vel: 0.4, decay: 15 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) b[s0 + i] += x[i]; } return [biquad(b, 'lp', 1500)]; };
S.disgust = () => { const b = make(1.4); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; const f = 300 * Math.pow(0.4, t / 1.2) * (1 + 0.04 * Math.sin(t * 40)); p += f / SR; b[i] = saw(p) * Math.min(1, t * 20) * Math.max(0, 1 - t / 1.4) * 0.5; } return [sweepLP(b, (t) => 1800 * (0.6 + 0.4 * Math.sin(t * 7)) + 300)]; };
S.shovel = () => { const n = noiseBurst(0.5, { lp: 5000, hp: 800, decay: 5, vel: 0.5 }); return [sweepBP(n, (t) => 2500 - t * 2000, 2)]; };
S.squelch = () => { const b = make(0.4); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (200 + 300 * Math.sin(t * 25)) / SR; b[i] = (Math.sin(2 * Math.PI * p) * 0.5 + nz() * 0.3) * Math.exp(-t * 8); } return [biquad(b, 'lp', 1200)]; };
S.cartRoll = (o) => { const b = bed(o.dur, { lp: 300, hp: 40, vel: 0.35, wobble: 0.8, rate: 3 }); for (let t = 0.2; t < o.dur; t += 0.38) { const x = noiseBurst(0.08, { lp: 1500, decay: 50, vel: 0.5 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i]; } return [b]; };
S.snore = () => { const b = make(2.4); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; const inh = t < 1.3; p += (inh ? 70 : 90) / SR; const e = inh ? Math.sin(Math.PI * t / 1.3) : Math.sin(Math.PI * (t - 1.3) / 1.1) * 0.5; b[i] = (saw(p) * 0.6 + nz() * 0.4) * e * 0.5; } return [biquad(b, 'lp', 700)]; };
S.flyBuzz = (o) => { const b = make(o.dur); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (210 + 25 * Math.sin(t * 7) + 15 * Math.sin(t * 13)) / SR; b[i] = saw(p) * 0.3 * (0.6 + 0.4 * Math.sin(t * 3)); } return [biquad(b, 'bp', 600, 1.5)]; };
S.sigh = () => { const b = make(1.6); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = nz() * Math.sin(Math.PI * t / 1.6) ** 1.5 * 0.6; } return [sweepBP(b, (t) => 900 - t * 300, 1.5)]; };
S.ambFogStreet = (o) => { const b = bed(o.dur, { lp: 600, hp: 60, vel: 0.12, wobble: 0.4, rate: 0.08 }); for (let t = 3; t < o.dur; t += 6 + rnd() * 6) { const x = tone(1.2, 180, 175, { vel: 0.08, decay: 1.5, att: 0.2 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i]; } return [b]; };
S.ambEvening = (o) => { const b = bed(o.dur, { lp: 800, hp: 80, vel: 0.1 }); const m = S.murmur({ dur: o.dur })[0]; for (let i = 0; i < b.length; i++) b[i] += m[i] * 0.3; return [b]; };
S.clockTicks = (o) => { const b = make(o.dur); for (let t = 0, k = 0; t < o.dur; t += 0.5, k++) { const x = noiseBurst(0.04, { lp: 6000, hp: k % 2 ? 2500 : 1800, decay: 120, vel: 0.8 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i]; } return [b]; };
S.clockChime = () => { const b = make(6); [0, 1.5, 3.0, 4.5].forEach((t0, k) => { const x = bell(mtof([67, 64, 65, 60][k]), 2.5, 0.35, 2.76, 2); const s0 = Math.floor(t0 * SR); for (let i = 0; i < x.length && s0 + i < b.length; i++) b[s0 + i] += x[i]; }); return [b]; };
S.knock = () => { const a = tone(0.18, 180, 90, { vel: 0.8, decay: 25 }); const n = noiseBurst(0.08, { lp: 3000, decay: 60, vel: 0.6 }); for (let i = 0; i < n.length; i++) a[i] += n[i]; return [a]; };
S.pew = () => { const b = make(0.25); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = nz() * Math.exp(-t * 25) * 0.7; } return [sweepBP(b, (t) => 1800 - t * 4000, 2)]; };
S.tink = () => [tone(0.4, 3400, 3300, { vel: 0.35, decay: 12 })];
S.footTap = (o) => { const b = make(o.dur); for (let t = 0; t < o.dur; t += 0.35) { const x = noiseBurst(0.08, { lp: 2000, hp: 200, decay: 50, vel: 0.6 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i]; } return [b]; };
S.boing = () => { const b = make(0.9); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (200 + 150 * Math.sin(t * 40) * Math.exp(-t * 3) + t * 200) / SR; b[i] = Math.sin(2 * Math.PI * p) * Math.exp(-t * 3) * 0.6; } return [b]; };
S.cartoonShock = () => { const b = make(0.8); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (300 * Math.pow(6, Math.min(1, t / 0.25))) / SR; b[i] = (sq(p) * 0.3 + Math.sin(2 * Math.PI * p) * 0.3) * (t < 0.6 ? 1 : (0.8 - t) / 0.2); } return [biquad(b, 'lp', 4000)]; };
S.question = () => { const b = make(0.7); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (500 * Math.pow(1.6, t / 0.6)) / SR; b[i] = tri(p) * Math.sin(Math.PI * t / 0.7) * 0.4; } return [b]; };
S.ambRoom = (o) => [bed(o.dur, { lp: 500, hp: 60, vel: 0.06 })];
S.ambHall = (o) => { const b = bed(o.dur, { lp: 700, hp: 60, vel: 0.08 }); const m = S.murmur({ dur: o.dur })[0]; for (let i = 0; i < b.length; i++) b[i] += m[i] * 0.25; return [b]; };
S.clink = () => [bell(2800, 0.8, 0.3, 2.4, 0.8)];
S.splash = () => { const n = noiseBurst(1.4, { lp: 6000, hp: 200, decay: 3, vel: 0.8, att: 0.01 }); return [sweepLP(n, (t) => 6000 - t * 3500)]; };
S.ambUnderwater = (o) => [bed(o.dur, { lp: 350, hp: 30, vel: 0.4, wobble: 0.5, rate: 0.15 })];
S.bubbles = (o) => { const b = make(o.dur); for (let t = 0; t < o.dur - 0.2; t += 0.05 + rnd() * 0.3) { const x = tone(0.06, 500 + rnd() * 900, 1500 + rnd() * 1500, { vel: 0.25, decay: 30 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i]; } return [b]; };
S.wade = (o) => { const b = make(o.dur); for (let t = 0.2; t < o.dur - 0.5; t += 0.9 + rnd() * 0.3) { const x = noiseBurst(0.5, { lp: 2500, hp: 200, decay: 6, vel: 0.5, att: 0.05 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i]; } return [b]; };
S.pop = () => [tone(0.12, 900, 300, { vel: 0.5, decay: 30 })];
S.ding = () => [bell(mtof(88), 1.8, 0.4, 3.0, 1)];
S.fanfare = () => { const b = make(5); const notes = [[0, 60, 0.3], [0.3, 64, 0.3], [0.6, 67, 0.6], [1.3, 67, 0.25], [1.55, 72, 1.6]]; notes.forEach(([t0, n, d]) => { for (const o of [0, 4, 7]) { const x = brass(mtof(n + o - 12 * (o > 0 ? 0 : 0)), d, 0.18); const s0 = Math.floor(t0 * SR); for (let i = 0; i < x.length && s0 + i < b.length; i++) b[s0 + i] += x[i] * (o ? 0.5 : 1); } }); const tp = timp(mtof(36), 0.8); for (let i = 0; i < tp.length; i++) b[Math.floor(1.55 * SR) + i] += tp[i]; return [b]; };
S.clothRustle = () => [noiseBurst(0.6, { lp: 4000, hp: 1200, decay: 5, vel: 0.35, att: 0.08 })];
S.murmur = (o) => { const b = make(o.dur); for (let v = 0; v < 6; v++) { let p = rnd(); const base = 110 + rnd() * 120; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (base + 30 * Math.sin(t * (2 + v) + v)) / SR; const syl = Math.max(0, Math.sin(t * (3 + v * 0.7) + v * 2)) * Math.max(0, Math.sin(t * 0.4 + v)); b[i] += saw(p) * syl * 0.08; } } biquad(b, 'bp', 700, 0.8); const f = Math.floor(0.5 * SR); for (let i = 0; i < f && i < b.length; i++) { b[i] *= i / f; b[b.length - 1 - i] *= i / f; } return [b]; };
S.whisper = () => { const b = make(1.5); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = nz() * Math.max(0, Math.sin(t * 18)) * Math.sin(Math.PI * t / 1.5) * 0.5; } return [biquad(b, 'bp', 3000, 1.5)]; };
S.chainJingle = () => { const b = make(1.2); for (let k = 0; k < 10; k++) { const x = bell(3000 + rnd() * 3000, 0.4, 0.15, 2.3, 0.5); const s0 = Math.floor(rnd() * 0.6 * SR); for (let i = 0; i < x.length; i++) b[s0 + i] += x[i]; } return [b]; };
S.coins = () => S.chainJingle();
S.bassDrop = () => { const b = make(2.5); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (110 * Math.pow(0.3, t / 1.2) + 30) / SR; b[i] = (Math.sin(2 * Math.PI * p) + 0.3 * saw(p)) * Math.min(1, t * 50) * Math.exp(-t * 0.9) * 0.8; } return [biquad(b, 'lp', 400)]; };
S.fireCrackle = (o) => { const b = bed(o.dur, { lp: 900, hp: 100, vel: 0.12, wobble: 0.6, rate: 0.5 }); for (let t = 0; t < o.dur; t += 0.03 + rnd() * 0.25) { const x = noiseBurst(0.02, { lp: 7000, hp: 1500, decay: 200, vel: 0.5 + rnd() * 0.5 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i]; } return [b]; };
S.kitchen = (o) => { const b = S.murmur(o)[0]; for (let t = 0.5; t < o.dur; t += 0.3 + rnd() * 0.5) { const x = rnd() < 0.6 ? noiseBurst(0.06, { lp: 3000, hp: 500, decay: 60, vel: 0.4 }) : bell(1500 + rnd() * 1500, 0.4, 0.08, 2.1, 0.6); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i]; } return [b]; };
S.sizzle = (o) => [bed(o.dur, { lp: 9000, hp: 3000, vel: 0.15, wobble: 0.5, rate: 2 })];
S.creak = (o) => { const b = make(o.dur); for (let t = 0; t < o.dur - 1; t += 2.4) { const [x] = S.doorCreak(); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i] * 0.4; } return [b]; };
S.mechanism = (o) => { const b = make(o.dur); for (let t = 0; t < o.dur; t += 0.18) { const x = noiseBurst(0.04, { lp: 2500, hp: 400, decay: 80, vel: 0.5 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i]; } const r = bed(o.dur, { lp: 300, hp: 60, vel: 0.2, wobble: 0.7, rate: 2.5 }); for (let i = 0; i < b.length; i++) b[i] += r[i]; return [b]; };
S.pawRun = (o) => { const b = make(o.dur); for (let t = 0; t < o.dur; t += 0.11) { const x = noiseBurst(0.03, { lp: 3000, hp: 600, decay: 90, vel: 0.35 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i]; } return [b]; };
S.bark = () => { const b = make(0.8); [0, 0.35].forEach((t0) => { let p = 0; for (let i = 0; i < 0.22 * SR; i++) { const t = i / SR; p += (500 - t * 900) / SR; b[Math.floor(t0 * SR) + i] += (saw(p) * 0.6 + nz() * 0.3) * Math.sin(Math.PI * t / 0.22) * 0.6; } }); return [biquad(b, 'bp', 1000, 1)]; };
S.ambMarket = (o) => { const b = bed(o.dur, { lp: 1500, hp: 120, vel: 0.08 }); for (let t = 1; t < o.dur; t += 2 + rnd() * 3) { const x = noiseBurst(0.1, { lp: 2500, hp: 300, decay: 30, vel: 0.3 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i]; } return [b]; };
S.horse = (o) => { const b = make(o.dur); for (let t = 0, k = 0; t < o.dur; t += k % 2 ? 0.15 : 0.35, k++) { const x = tone(0.1, 900, 500, { vel: 0.35, decay: 40 }); const n = noiseBurst(0.06, { lp: 4000, hp: 800, decay: 70, vel: 0.3 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i] + (n[i] || 0); } return [b]; };
S.tannery = (o) => { const b = bed(o.dur, { lp: 700, hp: 60, vel: 0.08 }); for (let t = 1; t < o.dur; t += 1.5 + rnd() * 2) { const x = noiseBurst(0.4, { lp: 1500, hp: 200, decay: 6, vel: 0.2, att: 0.05 }); const s0 = Math.floor(t * SR); for (let i = 0; i < x.length; i++) if (s0 + i < b.length) b[s0 + i] += x[i]; } return [b]; };
S.slosh = () => { const n = noiseBurst(0.9, { lp: 2000, hp: 150, decay: 4, vel: 0.6, att: 0.06 }); return [sweepBP(n, (t) => 600 + 500 * Math.sin(t * 9), 1.5)]; };
S.scrape = () => { const b = make(1.5); for (let k = 0; k < 4; k++) { const x = noiseBurst(0.3, { lp: 5000, hp: 1500, decay: 6, vel: 0.4, att: 0.05 }); const s0 = Math.floor(k * 0.35 * SR); for (let i = 0; i < x.length; i++) b[s0 + i] += x[i]; } return [b]; };
S.cashRegister = () => { const b = make(2); const n = noiseBurst(0.3, { lp: 4000, hp: 500, decay: 12, vel: 0.5 }); for (let i = 0; i < n.length; i++) b[i] += n[i]; const d = bell(mtof(93), 1.6, 0.45, 2.0, 0.8); for (let i = 0; i < d.length; i++) b[Math.floor(0.25 * SR) + i] += d[i]; return [b]; };
S.gasIgnite = () => { const b = make(1.2); const p = noiseBurst(0.04, { lp: 6000, hp: 1500, decay: 100, vel: 0.6 }); for (let i = 0; i < p.length; i++) b[i] += p[i]; const w = make(1.0); for (let i = 0; i < w.length; i++) { const t = i / SR; w[i] = nz() * Math.min(1, t / 0.05) * Math.exp(-t * 2.5) * 0.5; } biquad(w, 'lp', 1200); for (let i = 0; i < w.length; i++) b[Math.floor(0.03 * SR) + i] += w[i]; return [b]; };

console.log('sfx...');
let missing = new Set();
for (const c of SFX) {
  const fn = S[c.name];
  if (!fn) { missing.add(c.name); continue; }
  seed = Math.floor(c.t * 1000) + 7;
  const [buf] = fn({ dur: c.dur ?? 3, surface: c.surface });
  if (buf.some((v) => !Number.isFinite(v))) { if (!globalThis.__bad) globalThis.__bad = new Set(); globalThis.__bad.add(c.name); for (let i = 0; i < buf.length; i++) if (!Number.isFinite(buf[i])) buf[i] = 0; }
  add(sfxL, sfxR, c.t, buf, c.gain ?? 0.5, c.pan ?? 0);
}
if (missing.size) console.log('missing sfx:', [...missing].join(', '));
if (globalThis.__bad) console.log('non-finite sfx (zeroed):', [...globalThis.__bad].join(', '));
reverb(sfxL, sfxR, 0.25, 0.8);

// ---------- normalize + write ----------
function peak(...bs) { let m = 0; for (const b of bs) for (let i = 0; i < b.length; i++) m = Math.max(m, Math.abs(b[i])); return m; }
function softclip(x) { return Math.tanh(x); }
const musPeak = peak(musL, musR), sfxPeak = peak(sfxL, sfxR);
const musG = 0.32 / musPeak, sfxG = 0.7 / sfxPeak; // music sits low under the future voice-over
const total = Math.floor(VIDEO.total * SR);
function wav(file, L, R, g) {
  const buf = Buffer.alloc(44 + total * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + total * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(total * 4, 40);
  for (let i = 0; i < total; i++) {
    const fade = i > total - SR * 2 ? (total - i) / (SR * 2) : 1;
    buf.writeInt16LE(Math.round(clamp(softclip(L(i) * g * fade), -1, 1) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(clamp(softclip(R(i) * g * fade), -1, 1) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(file, buf);
  console.log('wrote', file);
}
fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });
wav(path.join(ROOT, 'out/music.wav'), (i) => musL[i], (i) => musR[i], musG);
wav(path.join(ROOT, 'out/sfx.wav'), (i) => sfxL[i], (i) => sfxR[i], sfxG);
wav(path.join(ROOT, 'out/audio.wav'), (i) => musL[i] * musG + sfxL[i] * sfxG, (i) => musR[i] * musG + sfxR[i] * sfxG, 1);
