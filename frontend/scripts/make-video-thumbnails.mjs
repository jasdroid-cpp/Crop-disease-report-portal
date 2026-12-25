// Generate real thumbnails from the uploaded videos using headless Chrome.
// Usage: node scripts/make-video-thumbnails.mjs <baseUrl>
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const BASE = process.argv[2] || 'http://localhost:5173';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const OUT_DIR = path.resolve('public/videos');
const VIDEOS = ['video1.mp4', 'video2.mp4', 'video3.mp4'];
const TIME = 1.5;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      const json = await res.json();
      if (json.webSocketDebuggerUrl) return json.webSocketDebuggerUrl;
    } catch {}
    await wait(300);
  }
  throw new Error('Chrome CDP did not start');
}

const chrome = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--no-proxy-server',
  `--remote-debugging-port=${PORT}`,
  '--user-data-dir=' + path.join(os.tmpdir(), 'km-chrome-thumbs'),
  'about:blank',
], { stdio: 'ignore' });

let rawWs;
try {
  const wsUrl = await getWsUrl();
  rawWs = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    rawWs.addEventListener('open', res);
    rawWs.addEventListener('error', rej);
  });

  let nextId = 0;
  const pending = new Map();
  let sessionId = null;

  rawWs.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  });

  const call = (method, params = {}, useSession = true) =>
    new Promise((resolve, reject) => {
      const msgId = ++nextId;
      pending.set(msgId, { resolve, reject });
      const payload = { id: msgId, method, params };
      if (useSession && sessionId) payload.sessionId = sessionId;
      rawWs.send(JSON.stringify(payload));
    });

  const { targetId } = await call('Target.createTarget', { url: 'about:blank' }, false);
  const attached = await call('Target.attachToTarget', { targetId, flatten: true }, false);
  sessionId = attached.sessionId;

  await call('Page.enable');
  await call('Page.navigate', { url: `${BASE}/` });
  await wait(3000);
  const diag = await call('Runtime.evaluate', { returnByValue: true, expression: `(async () => { let status = 'n/a'; try { const r = await fetch('/videos/video1.mp4', { headers: { Range: 'bytes=0-1023' } }); status = r.status + ' ' + r.headers.get('content-type'); } catch (e) { status = 'fetch error: ' + e.message; } return { href: location.href, title: document.title, status }; })()` , awaitPromise: true });
  console.log('page:', JSON.stringify(diag.result?.value));

  await mkdir(OUT_DIR, { recursive: true });

  for (const name of VIDEOS) {
    const result = await call('Runtime.evaluate', {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        const v = document.createElement('video');
        v.src = '/videos/${name}';
        v.muted = true;
        v.playsInline = true;
        v.preload = 'auto';
        await new Promise((resolve, reject) => {
          const t = setTimeout(() => reject(new Error('metadata timeout')), 30000);
          v.addEventListener('loadedmetadata', () => { clearTimeout(t); resolve(); }, { once: true });
          v.addEventListener('error', () => { clearTimeout(t); reject(new Error('video error ' + (v.error && v.error.code))); }, { once: true });
        });
        const target = Math.min(${TIME}, Math.max(0.1, v.duration / 3));
        await new Promise((resolve, reject) => {
          const t = setTimeout(() => reject(new Error('seek timeout')), 30000);
          v.addEventListener('seeked', () => { clearTimeout(t); resolve(); }, { once: true });
          v.currentTime = target;
        });
        const canvas = document.createElement('canvas');
        const w = 1280;
        const h = Math.round(w * (v.videoHeight / v.videoWidth));
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(v, 0, 0, w, h);
        return {
          dataUrl: canvas.toDataURL('image/jpeg', 0.82),
          duration: v.duration,
          width: v.videoWidth,
          height: v.videoHeight,
        };
      })()`,
    });
    if (result.exceptionDetails) {
      throw new Error(`${name}: ${result.exceptionDetails.text} ${result.exceptionDetails.exception?.description || ''}`);
    }
    const { dataUrl, duration, width, height } = result.result.value;
    const b64 = dataUrl.split(',')[1];
    const outName = name.replace(/\.mp4$/, '.jpg');
    await writeFile(path.join(OUT_DIR, outName), Buffer.from(b64, 'base64'));
    console.log(`${name}: ${width}x${height}, ${duration.toFixed(1)}s -> public/videos/${outName}`);
  }
} finally {
  try { rawWs?.close(); } catch {}
  chrome.kill();
}
