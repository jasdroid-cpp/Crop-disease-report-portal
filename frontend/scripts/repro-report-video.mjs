// Reproduces "blank page when uploading a crop video" in a real Chrome.
// Prints every console message, page error and network call for /reports.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = 'http://localhost:5173';
const STAMP = Date.now();
const EMAIL = `videobug${STAMP}@example.com`;
const PASSWORD = 'Testpass123';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'krishi-'));

const log = (...args) => console.log(...args);

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  userDataDir: path.join(tmp, 'profile'),
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});

const page = await browser.newPage();

page.on('console', async (msg) => {
  const text = msg.text().slice(0, 400);
  if (/Maximum update depth|Too many re-renders|already exists/i.test(text)) {
    const args = await Promise.all(
      msg.args().map((arg) => arg.jsonValue().catch(() => '<value>'))
    );
    log('CONSOLE', msg.type().toUpperCase(), text);
    log('  ARGS', JSON.stringify(args).slice(0, 3000));
    log('  STACK', JSON.stringify(msg.stackTrace()).slice(0, 2000));
    return;
  }
  log('CONSOLE', msg.type().toUpperCase(), text);
});
page.on('pageerror', (err) => log('PAGEERROR', String(err).slice(0, 800)));
page.on('requestfailed', (req) =>
  log('REQFAILED', req.method(), req.url().slice(0, 120), req.failure()?.errorText)
);
page.on('response', (res) => {
  const url = res.url();
  if (url.includes('/api/')) log('NET', res.status(), res.request().method(), url.replace(APP, ''));
});

// 1. Make a real WebM video in the browser.
await page.goto(APP, { waitUntil: 'domcontentloaded' });

const BIG = process.env.BIG === '1';

const base64 = await page.evaluate(async (big) => {
  const canvas = document.createElement('canvas');
  canvas.width = big ? 1280 : 320;
  canvas.height = big ? 720 : 240;
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(15);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
    ? 'video/webm;codecs=vp8'
    : 'video/webm';
  const recorder = new MediaRecorder(
    stream,
    big ? { mimeType: mime, videoBitsPerSecond: 9000000 } : { mimeType: mime }
  );
  const chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);

  let frame = 0;
  const timer = setInterval(() => {
    frame += 1;
    ctx.fillStyle = frame % 2 ? '#3d7a2a' : '#c8b04a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#5b3a1a';
    ctx.fillRect((frame * 7) % 300, 40 + (frame % 60), 30, 30);
  }, 60);

  const stopped = new Promise((r) => (recorder.onstop = r));
  recorder.start();
  await new Promise((r) => setTimeout(r, big ? 20000 : 2000));
  clearInterval(timer);
  recorder.stop();
  await Promise.race([stopped, new Promise((r) => setTimeout(r, 5000))]);

  const blob = new Blob(chunks, { type: 'video/webm' });
  const buffer = await blob.arrayBuffer();
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return { data: btoa(binary), type: blob.type, size: blob.size };
}, BIG);

const videoPath = path.join(tmp, 'crop.webm');
fs.writeFileSync(videoPath, Buffer.from(base64.data, 'base64'));
log('VIDEO', base64.type, base64.size, 'bytes, chunks captured');
if (base64.size < 1000) {
  log('VIDEO TOO SMALL - recording failed');
  await browser.close();
  process.exit(1);
}

// 2. Register and log in through the real API.
const auth = await page.evaluate(
  async (email, password) => {
    const reg = await fetch('/crop-disease-backend/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        fullName: 'Video Bug Tester',
        email,
        mobileNumber: '9876543210',
        password,
        role: 'farmer',
      }),
    }).then((r) => r.status);

    const login = await fetch('/crop-disease-backend/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    }).then(async (r) => ({ status: r.status, body: await r.text() }));

    return { reg, login };
  },
  EMAIL,
  PASSWORD
);
log('AUTH register', auth.reg, 'login', auth.login.status, auth.login.body.slice(0, 120));

// 3. Open the report page.
await page.goto(`${APP}/report`, { waitUntil: 'networkidle2' });
await page.waitForSelector('#scanCrop', { timeout: 15000 });
log('REPORT PAGE ready');

await page.select('#scanCrop', 'Tomato');

// 4. Upload the video, exactly like a user picking a file.
const input = await page.$('input[type=file]');
await input.uploadFile(videoPath);
log('VIDEO uploaded, waiting for the scan...');
await new Promise((r) => setTimeout(r, 8000));

const afterUpload = await page.evaluate(() => ({
  rootLength: document.getElementById('root')?.innerHTML.length ?? -1,
  hasVideo: !!document.querySelector('video'),
  bodyText: document.body.innerText.slice(0, 400),
}));
log('AFTER UPLOAD', JSON.stringify(afterUpload, null, 2));

// 5. Fill the form and submit.
const clickButton = async (label) => {
  const clicked = await page.evaluate((text) => {
    const targets = [
      ...document.querySelectorAll('button, a'),
    ];
    const button = targets.find((b) =>
      b.textContent.trim().toLowerCase().startsWith(text)
    );
    if (!button) return false;
    button.click();
    return true;
  }, label);
  log('CLICK', label, clicked);
  await new Promise((r) => setTimeout(r, 1200));
};

await clickButton('next');
const cropField = await page.$('#cropName');
if (cropField) {
  await cropField.click({ clickCount: 3 });
  await cropField.type('Tomato');
}
await clickButton('next');

const desc = await page.$('#desc');
if (desc) {
  await desc.click();
  await desc.type('Leaves are turning yellow with brown spots on many plants.', {
    delay: 80,
  });
}
await clickButton('next');

await page.select('#rState', 'Maharashtra');
await new Promise((r) => setTimeout(r, 500));
const districts = await page.$$eval('#rDistrict option', (options) =>
  options.map((o) => o.value).filter(Boolean)
);
log('DISTRICTS', districts.slice(0, 3));
if (districts[0]) await page.select('#rDistrict', districts[0]);
await clickButton('next');

const before = await page.evaluate(() => document.getElementById('root')?.innerHTML.length ?? -1);
log('ROOT BEFORE SUBMIT', before);

await clickButton('submit');
await new Promise((r) => setTimeout(r, 9000));

const afterSubmit = await page.evaluate(() => ({
  rootLength: document.getElementById('root')?.innerHTML.length ?? -1,
  bodyText: document.body.innerText.slice(0, 600),
}));
log('AFTER SUBMIT', JSON.stringify(afterSubmit, null, 2));

await page.screenshot({ path: path.join(tmp, 'after.png') });
log('SCREENSHOT', path.join(tmp, 'after.png'));

// 6. Did the report reach "My Reports"?
await clickButton('view my reports');
await new Promise((r) => setTimeout(r, 4000));
const dashboard = await page.evaluate(() => ({
  url: location.pathname,
  rootLength: document.getElementById('root')?.innerHTML.length ?? -1,
  bodyText: document.body.innerText.slice(0, 900),
}));
log('DASHBOARD', JSON.stringify(dashboard, null, 2));

await browser.close();
log('DONE');
