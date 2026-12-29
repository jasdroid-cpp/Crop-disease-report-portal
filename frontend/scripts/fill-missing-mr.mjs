// Fill missing Marathi entries (after Google rate-limited us) with MyMemory,
// then rebuild src/lib/translations.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INPUT = path.resolve(__dirname, 'translatable.json');
const CACHE = path.resolve(__dirname, 'translation-cache.json');
const OUTPUT = path.resolve(__dirname, '..', 'src', 'lib', 'translations.json');

const LANGS = ['hi', 'mr'];
const all = JSON.parse(fs.readFileSync(INPUT, 'utf8')).filter(
  (s) => !/^\{[a-zA-Z]+\}$/.test(s)
);
const cache = JSON.parse(fs.readFileSync(CACHE, 'utf8'));

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function myMemory(text) {
  const url =
    'https://api.mymemory.translated.net/get?q=' +
    encodeURIComponent(text) +
    '&langpair=en|mr&de=krishimitra@example.com';
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data.quotaFinished) throw new Error('quota finished');
      const out = data?.responseData?.translatedText;
      if (typeof out === 'string' && out && out !== text) return out;
      throw new Error('empty');
    } catch (err) {
      if (attempt === 2) throw err;
      await sleep(1000 * (attempt + 1));
    }
  }
  return null;
}

const missing = all.filter(
  (s) => !(s in cache.mr) || cache.mr[s] === s
);
console.log('missing mr:', missing.length);

let quotaHit = false;
let done = 0;
for (const src of missing) {
  if (quotaHit) break;
  if (Buffer.byteLength(src, 'utf8') > 450) {
    cache.mr[src] = cache.mr[src] ?? src;
    continue;
  }
  try {
    const tr = await myMemory(src);
    cache.mr[src] = tr || src;
  } catch (err) {
    console.warn('failed:', src.slice(0, 40), err.message);
    if (err.message.includes('quota')) quotaHit = true;
    cache.mr[src] = cache.mr[src] ?? src;
  }
  done++;
  if (done % 25 === 0) {
    fs.writeFileSync(CACHE, JSON.stringify(cache));
    console.log('done', done, '/', missing.length);
  }
  await sleep(120);
}
fs.writeFileSync(CACHE, JSON.stringify(cache));

const output = {};
for (const lang of LANGS) {
  output[lang] = {};
  for (const src of all) {
    const value = cache[lang]?.[src];
    if (value && value !== src) output[lang][src] = value;
  }
}
fs.writeFileSync(OUTPUT, JSON.stringify(output));
console.log(
  'wrote output. hi:',
  Object.keys(output.hi).length,
  'mr:',
  Object.keys(output.mr).length,
  'remaining untranslated:',
  all.filter((s) => !output.mr[s]).length,
  'bytes:',
  fs.statSync(OUTPUT).size
);
