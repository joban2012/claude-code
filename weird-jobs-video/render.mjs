// Headless frame-by-frame renderer.
//   node render.mjs --stills 5,30,45 [--w 1920]           -> out/stills/*.png
//   node render.mjs --w 3840 --fps 60 --workers 2          -> out/film_video.mp4 (+ audio mux if out/audio.wav exists)
//   node render.mjs --from 50 --to 115 --out out/s2.mp4    -> one section
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
import { VIDEO } from './config.js';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || '/usr/local/lib/node_modules', 'playwright'))); }

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]] : a), []));
const W = +(args.w || VIDEO.width), FPS = +(args.fps || VIDEO.fps);
const FROM = +(args.from ?? 0), TO = +(args.to ?? VIDEO.total);
const WORKERS = +(args.workers || 1);
const OUT = args.out || 'out/film_video.mp4';
const ROOT = path.dirname(new URL(import.meta.url).pathname);
fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });

const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
await new Promise((r) => server.listen(0, r));
const PORT = server.address().port;
const launchArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--js-flags=--max-old-space-size=6000'];
if (args.gpu) launchArgs.splice(0, 2, '--use-angle=default', '--enable-gpu');

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('console', (m) => { const t = m.text(); if (!/GPU stall|GL Driver/.test(t)) console.log('[page]', t); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${PORT}/index.html?w=${W}`);
  await page.waitForFunction('window.ready === true', null, { timeout: 120000 });
  return page;
}

if (args.stills) {
  const browser = await chromium.launch({ args: launchArgs });
  const page = await openPage(browser);
  fs.mkdirSync(path.join(ROOT, 'out/stills'), { recursive: true });
  for (const t of String(args.stills).split(',').map(Number)) {
    const t0 = Date.now();
    await page.evaluate((t) => window.renderFrame(t), t);
    const d = await page.evaluate(() => window.grabFrame(0.92));
    const f = path.join(ROOT, `out/stills/t${String(t.toFixed(2)).padStart(7, '0')}.jpg`);
    fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
    console.log('still', t, f, Date.now() - t0, 'ms');
  }
  await browser.close(); server.close(); process.exit(0);
}

const f0 = Math.round(FROM * FPS), f1 = Math.round(TO * FPS), N = f1 - f0;
const per = Math.ceil(N / WORKERS);
const segDir = path.join(ROOT, 'out/segments'); fs.mkdirSync(segDir, { recursive: true });
const tStart = Date.now();
let done = 0;
async function worker(k) {
  const a = f0 + k * per, b = Math.min(f1, a + per);
  if (a >= b) return null;
  const seg = path.join(segDir, `seg_${String(f0).padStart(6, '0')}_${k}.mp4`);
  const marker = seg + '.done';
  if (fs.existsSync(marker) && !args.force) { done += b - a; return seg; }
  const browser = await chromium.launch({ args: launchArgs });
  const page = await openPage(browser);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', String(args.crf || 17), '-pix_fmt', 'yuv420p', '-r', String(FPS), seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < b; f++) {
    const d = await page.evaluate((t) => { window.renderFrame(t); return window.grabFrame(0.95); }, f / FPS);
    const buf = Buffer.from(d.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    done++;
    if (done % 30 === 0) {
      const el = (Date.now() - tStart) / 1000, rate = done / el;
      const line = `${new Date().toISOString()} frames ${done}/${N} ${(rate).toFixed(2)} fps, eta ${((N - done) / rate / 60).toFixed(1)} min`;
      fs.writeFileSync(path.join(ROOT, 'out/progress.txt'), line + '\n');
      if (done % 300 === 0) console.log(line);
    }
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await browser.close();
  fs.writeFileSync(marker, 'ok');
  return seg;
}
const segs = (await Promise.all(Array.from({ length: WORKERS }, (_, k) => worker(k)))).filter(Boolean);
const list = path.join(segDir, `list_${f0}.txt`);
fs.writeFileSync(list, segs.map((s) => `file '${s}'`).join('\n'));
await new Promise((r) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(ROOT, OUT)], { stdio: 'inherit' }).on('close', r));
console.log('wrote', OUT, ((Date.now() - tStart) / 60000).toFixed(1), 'min');
server.close();
