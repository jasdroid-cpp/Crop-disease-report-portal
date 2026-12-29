// Build src/lib/translations.json from scripts/translatable.json.
// Translations are fetched once from the public Google Translate text endpoint
// and cached in scripts/translation-cache.json, so the site itself never calls
// Google at runtime.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INPUT = path.resolve(__dirname, 'translatable.json');
const CACHE = path.resolve(__dirname, 'translation-cache.json');
const OUTPUT = path.resolve(__dirname, '..', 'src', 'lib', 'translations.json');

const LANGS = ['hi', 'mr'];
const SEP = '\n@@SEP@@\n';
const MAX_BATCH_CHARS = 3000;
const MAX_BATCH_ITEMS = 24;

const all = JSON.parse(fs.readFileSync(INPUT, 'utf8')).filter(
  (s) => !/^\{[a-zA-Z]+\}$/.test(s)
);

let cache = {};
if (fs.existsSync(CACHE)) {
  cache = JSON.parse(fs.readFileSync(CACHE, 'utf8'));
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function requestBatch(lang, items) {
  const body = 'q=' + encodeURIComponent(items.join(SEP));
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${lang}&dt=t`;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
        signal: AbortSignal.timeout(30000),
      });
      if (res.status === 429) throw new Error('HTTP 429');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const text = data[0].map((part) => part[0]).join('');
      const parts = text.split(/@@SEP@@/).map((s) => s.replace(/^\n+|\n+$/g, '').trim());
      if (parts.length === items.length) return parts;
      throw new Error(`split mismatch ${parts.length}/${items.length}`);
    } catch (err) {
      if (attempt === 5) throw err;
      const wait = err.message === 'HTTP 429' ? 12000 * (attempt + 1) : 1200 * (attempt + 1);
      await sleep(wait);
    }
  }
  throw new Error('unreachable');
}

function buildBatches(items) {
  const batches = [];
  let cur = [];
  let chars = 0;
  for (const item of items) {
    if (cur.length && (cur.length >= MAX_BATCH_ITEMS || chars + item.length > MAX_BATCH_CHARS)) {
      batches.push(cur);
      cur = [];
      chars = 0;
    }
    cur.push(item);
    chars += item.length;
  }
  if (cur.length) batches.push(cur);
  return batches;
}

function saveCache() {
  fs.writeFileSync(CACHE, JSON.stringify(cache));
}

for (const lang of LANGS) {
  cache[lang] ??= {};
  const todo = all.filter((s) => !(s in cache[lang]));
  console.log(`[${lang}] total ${all.length}, missing ${todo.length}`);
  const batches = buildBatches(todo);
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    try {
      const translated = await requestBatch(lang, batch);
      batch.forEach((src, idx) => {
        cache[lang][src] = translated[idx] || src;
      });
      await sleep(250);
    } catch (err) {
      console.warn(`[${lang}] batch ${i + 1}/${batches.length} failed (${err.message}); retrying later`);
    }
    if ((i + 1) % 5 === 0 || i === batches.length - 1) {
      saveCache();
      console.log(`[${lang}] ${i + 1}/${batches.length} batches done`);
    }
  }
  saveCache();
}

const output = {};
for (const lang of LANGS) {
  output[lang] = {};
  for (const src of all) {
    const value = cache[lang][src];
    if (value && value !== src) output[lang][src] = value;
  }
}
fs.writeFileSync(OUTPUT, JSON.stringify(output));
console.log(
  'wrote',
  OUTPUT,
  'hi:',
  Object.keys(output.hi).length,
  'mr:',
  Object.keys(output.mr).length,
  'bytes:',
  fs.statSync(OUTPUT).size
);
