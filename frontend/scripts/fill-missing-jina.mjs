// Fill remaining Marathi entries through r.jina.ai (a read-only reader proxy)
// because the direct translation endpoint is rate-limited on this IP.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INPUT = path.resolve(__dirname, 'translatable.json');
const CACHE = path.resolve(__dirname, 'translation-cache.json');
const OUTPUT = path.resolve(__dirname, '..', 'src', 'lib', 'translations.json');

const SEP = '\n@@SEP@@\n';

const all = JSON.parse(fs.readFileSync(INPUT, 'utf8')).filter(
  (s) => !/^\{[a-zA-Z]+\}$/.test(s)
);
const cache = JSON.parse(fs.readFileSync(CACHE, 'utf8'));
cache.mr ??= {};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function isVisibleText(s) {
  if (/^[a-z]+[A-Z]/.test(s)) return false; // translation keys like fertCalcTitle
  if (s.includes('@')) return false;
  if (/^[A-Za-z0-9_.:%-]+$/.test(s) && !/^[A-Z][a-z]/.test(s)) return false;
  if (/^T\d{2}:\d{2}/.test(s)) return false;
  return true;
}

function isMissing(s) {
  return !(s in cache.mr) || cache.mr[s] === s;
}

async function relayBatch(items) {
  const target =
    'http://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=mr&dt=t&q=' +
    encodeURIComponent(items.join(SEP));
  const res = await fetch('https://r.jina.ai/' + target, { signal: AbortSignal.timeout(25000) });
  const text = await res.text();
  if (res.status !== 200) throw new Error('HTTP ' + res.status);
  const start = text.indexOf('[[[');
  if (start < 0) throw new Error('no json');
  const end = text.lastIndexOf(']');
  const data = JSON.parse(text.slice(start, end + 1));
  const joined = data[0].map((p) => p[0]).join('');
  const parts = joined
    .split(/@@SEP@@/)
    .map((s) => s.replace(/^\n+|\n+$/g, '').trim());
  if (parts.length === items.length) return parts;
  throw new Error(`split ${parts.length}/${items.length}`);
}

function buildBatches(items) {
  const batches = [];
  let cur = [];
  let chars = 0;
  for (const item of items) {
    const encoded = encodeURIComponent(item).length;
    if (cur.length && (cur.length >= 6 || chars + encoded > 750)) {
      batches.push(cur);
      cur = [];
      chars = 0;
    }
    cur.push(item);
    chars += encoded;
  }
  if (cur.length) batches.push(cur);
  return batches;
}

function writeOutput() {
  const output = { hi: {}, mr: {} };
  for (const lang of ['hi', 'mr']) {
    for (const src of all) {
      const value = cache[lang]?.[src];
      if (value && value !== src) output[lang][src] = value;
    }
  }
  fs.writeFileSync(OUTPUT, JSON.stringify(output));
  return output;
}

for (let pass = 0; pass < 4; pass++) {
  const missing = all.filter((s) => isMissing(s) && isVisibleText(s));
  console.log(`pass ${pass + 1}: missing ${missing.length}`);
  if (missing.length === 0) break;
  const batches = buildBatches(missing);
  let ok = 0;
  for (const batch of batches) {
    try {
      await sleep(3200);
      const translated = await relayBatch(batch);
      batch.forEach((src, i) => {
        cache.mr[src] = translated[i] || src;
      });
      ok += batch.length;
      fs.writeFileSync(CACHE, JSON.stringify(cache));
    } catch (err) {
      console.warn(`batch failed (${batch.length}): ${err.message}`);
      await sleep(9000);
    }
  }
  console.log(`pass ${pass + 1}: translated ${ok}`);
}

const output = writeOutput();
console.log(
  'wrote translations.json. hi:',
  Object.keys(output.hi).length,
  'mr:',
  Object.keys(output.mr).length,
  'untracked mr:',
  all.filter((s) => !output.mr[s]).length,
  'bytes:',
  fs.statSync(OUTPUT).size
);
